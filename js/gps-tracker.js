/**
 * Live GPS Latitude/Longitude Tracking Component for Presidency University
 *
 * Patterned after open-source GitHub browser GPS tracking & Kalman filtering components:
 * - Watch lifecycle, accuracy circle & heading model: domoritz/leaflet-locatecontrol
 * - 2D GPS coordinate noise/jitter smoothing: wouterbulten/kalman-filter
 * - Presidency University campus lat/lon anchors: sirida20/PresidencyUniversity-CampusNavHelper
 */

import { haversineMeters, MAP_SCALE_METERS_PER_PX } from './campus-data.js';

export class GpsKalmanFilter2D {
  constructor(qMetersPerSecond = 1.4) {
    this.q = qMetersPerSecond;
    this.variance = -1;
    this.lat = 0;
    this.lon = 0;
    this.timestamp = 0;
  }

  reset() {
    this.variance = -1;
    this.lat = 0;
    this.lon = 0;
    this.timestamp = 0;
  }

  process(lat, lon, accuracyMeters = 10, timestampMs = Date.now()) {
    const acc = Math.max(2, Number(accuracyMeters) || 10);

    if (this.variance < 0) {
      this.lat = lat;
      this.lon = lon;
      this.timestamp = timestampMs;
      this.variance = acc * acc;
      return { lat: this.lat, lon: this.lon, accuracy: acc };
    }

    // Reject sudden coarse cell-tower jumps when we already have a tight fix
    if (acc > 150 && Math.sqrt(this.variance) < 40) {
      return { lat: this.lat, lon: this.lon, accuracy: Math.round(Math.sqrt(this.variance)) };
    }

    const dtSec = Math.max(0.1, (timestampMs - this.timestamp) / 1000);
    this.variance += dtSec * this.q * this.q;
    this.timestamp = timestampMs;

    const measVar = acc * acc;
    const kalmanGain = this.variance / (this.variance + measVar);

    this.lat += kalmanGain * (lat - this.lat);
    this.lon += kalmanGain * (lon - this.lon);
    this.variance = (1 - kalmanGain) * this.variance;

    return {
      lat: this.lat,
      lon: this.lon,
      accuracy: Math.max(2, Math.round(Math.sqrt(this.variance) * 10) / 10)
    };
  }
}

export function projectLatLonToCampus(lat, lon, graph) {
  const geoNodes = Array.from(graph.vertices.values()).filter(
    (n) => Number.isFinite(n.lat) && Number.isFinite(n.lon)
  );
  if (geoNodes.length === 0) return null;

  const ranked = geoNodes
    .map((n) => ({
      node: n,
      meters: haversineMeters(lat, lon, n.lat, n.lon)
    }))
    .sort((a, b) => a.meters - b.meters);

  const nearest = ranked[0];
  const onCampus = nearest.meters <= 650;

  // IDW interpolation across 4 closest verified campus GPS anchors preserves local signboard alignment
  let svgX = nearest.node.x;
  let svgY = nearest.node.y;
  if (onCampus) {
    const anchors = ranked.slice(0, 4);
    let wSum = 0;
    let xSum = 0;
    let ySum = 0;
    for (const a of anchors) {
      const w = 1 / Math.pow(a.meters + 3, 2);
      wSum += w;
      xSum += a.node.x * w;
      ySum += a.node.y * w;
    }
    if (wSum > 0) {
      svgX = xSum / wSum;
      svgY = ySum / wSum;
    }
  }

  return {
    nearestNode: nearest.node,
    nearestMeters: Math.round(nearest.meters),
    onCampus,
    svgX,
    svgY,
    glbX: -12.5 - (svgX - 460) / 2.38,
    glbZ: -(svgY - 595) / 2.38,
    scalePxPerMeter: 1 / MAP_SCALE_METERS_PER_PX
  };
}

export class CampusGpsTracker {
  constructor(getGraph, onUpdate) {
    this.getGraph = getGraph;
    this.onUpdate = onUpdate;
    this.kalman = new GpsKalmanFilter2D(1.4);
    this.watchId = null;
    this.demoTimer = null;
    this.mode = 'idle'; // 'idle' | 'live' | 'demo'
    this.lastState = null;
    this.prevFiltered = null;
  }

  isActive() {
    return this.mode !== 'idle';
  }

  stop() {
    if (this.watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(this.watchId);
    }
    this.watchId = null;
    if (this.demoTimer) {
      clearInterval(this.demoTimer);
      this.demoTimer = null;
    }
    this.mode = 'idle';
    this.prevFiltered = null;
    this.lastState = null;
    this.kalman.reset();
    this.onUpdate({ active: false, mode: 'idle' });
  }

  _ingestFix(rawLat, rawLon, rawAcc, timestampMs, mode) {
    const filtered = this.kalman.process(rawLat, rawLon, rawAcc, timestampMs);
    const graph = this.getGraph();
    const proj = projectLatLonToCampus(filtered.lat, filtered.lon, graph);

    let headingDeg = this.lastState?.headingDeg ?? null;
    if (this.prevFiltered) {
      const moved = haversineMeters(this.prevFiltered.lat, this.prevFiltered.lon, filtered.lat, filtered.lon);
      if (moved >= 1.2) {
        const dLon = ((filtered.lon - this.prevFiltered.lon) * Math.PI) / 180;
        const y = Math.sin(dLon) * Math.cos((filtered.lat * Math.PI) / 180);
        const x =
          Math.cos((this.prevFiltered.lat * Math.PI) / 180) * Math.sin((filtered.lat * Math.PI) / 180) -
          Math.sin((this.prevFiltered.lat * Math.PI) / 180) * Math.cos((filtered.lat * Math.PI) / 180) * Math.cos(dLon);
        headingDeg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
      }
    }
    this.prevFiltered = { lat: filtered.lat, lon: filtered.lon };

    const state = {
      active: true,
      mode,
      rawLat,
      rawLon,
      rawAccuracy: Math.round(rawAcc || 10),
      lat: filtered.lat,
      lon: filtered.lon,
      accuracy: filtered.accuracy,
      headingDeg,
      timestamp: timestampMs,
      ...proj
    };
    this.lastState = state;
    this.onUpdate(state);
    return state;
  }

  startLive() {
    this.stop();
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.onUpdate({
        active: true,
        mode: 'error',
        error: 'Browser geolocation is not available. Use Demo Walk to test live GPS tracking.'
      });
      return;
    }

    this.mode = 'live';
    this.onUpdate({ active: true, mode: 'waiting', message: 'Requesting high-accuracy GPS fix...' });

    this.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        this._ingestFix(
          pos.coords.latitude,
          pos.coords.longitude,
          pos.coords.accuracy,
          pos.timestamp || Date.now(),
          'live'
        );
      },
      (err) => {
        const msg =
          err.code === 1
            ? 'Location permission denied. Allow location access or click Demo Walk.'
            : err.code === 2
              ? 'GPS position unavailable on this device. Click Demo Walk to test.'
              : 'GPS timed out waiting for satellites. Click Demo Walk to test.';
        this.onUpdate({ active: true, mode: 'error', error: msg });
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 1000
      }
    );
  }

  startDemoWalk(routePathIds = []) {
    this.stop();
    const graph = this.getGraph();
    const defaultIds = ['entrance', 'sports', 'fountain', 'admission', 'dblock', 'eblock'];
    const ids = (routePathIds.length >= 2 ? routePathIds : defaultIds).filter((id) => {
      const v = graph.vertices.get(id);
      return v && Number.isFinite(v.lat) && Number.isFinite(v.lon);
    });
    if (ids.length < 2) return;

    this.mode = 'demo';
    const pts = ids.map((id) => graph.vertices.get(id));
    let segIdx = 0;
    let segT = 0;

    const stepTick = () => {
      if (this.mode !== 'demo') return;
      const a = pts[segIdx];
      const b = pts[segIdx + 1];
      const lat = a.lat + (b.lat - a.lat) * segT;
      const lon = a.lon + (b.lon - a.lon) * segT;
      // Inject realistic ~2.5m GPS noise so Kalman smoothing visibly stabilizes coordinates
      const jitterLat = (Math.random() - 0.5) * 0.000045;
      const jitterLon = (Math.random() - 0.5) * 0.000045;
      this._ingestFix(lat + jitterLat, lon + jitterLon, 5.5, Date.now(), 'demo');

      segT += 0.14;
      if (segT >= 1) {
        segT = 0;
        segIdx = (segIdx + 1) % (pts.length - 1);
      }
    };

    stepTick();
    this.demoTimer = setInterval(stepTick, 650);
  }
}
