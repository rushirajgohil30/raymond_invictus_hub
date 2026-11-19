"use client";

import { useEffect, useRef } from "react";
import { preconnect, preloadModule } from "react-dom";
import "maplibre-gl/dist/maplibre-gl.css";

const projectLocation = [72.8405, 19.0406];

export default function LocationMap() {
  const mapRef = useRef(null);

  preconnect("https://basemaps.cartocdn.com", { crossOrigin: "anonymous" });
  preloadModule("/maplibre/worker.mjs");

  useEffect(() => {
    let map;
    let isCancelled = false;

    import("maplibre-gl").then((maplibregl) => {
      if (isCancelled) return;

      maplibregl.setWorkerUrl("/maplibre/worker.mjs");

      map = new maplibregl.Map({
        container: mapRef.current,
        style: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
        center: projectLocation,
        zoom: 13.2,
        scrollZoom: false,
        fadeDuration: 0,
        pixelRatio: Math.min(window.devicePixelRatio, 1.5),
      });

      map.addControl(
        new maplibregl.NavigationControl({ showCompass: false }),
        "top-right"
      );

      const marker = document.createElement("div");
      marker.className = "location-map__marker";
      new maplibregl.Marker({ element: marker })
        .setLngLat(projectLocation)
        .addTo(map);

      map.on("load", () => {
        map.setPaintProperty("water", "fill-color", "#c9d6d6");
      });
    });

    return () => {
      isCancelled = true;
      map?.remove();
    };
  }, []);

  return (
    <section className="location-map" id="location-map">
      <div className="location-map__inner">
        <div className="location-map__heading">
          <p className="location-map__eyebrow">Location</p>
          <h2 className="location-map__title">
            Connected to Mumbai&rsquo;s Finest
          </h2>
        </div>

        <div className="location-map__body">
          <div
            className="location-map__canvas"
            ref={mapRef}
            role="region"
            aria-label="Map of Mahim, Mumbai"
          />

          <div className="location-map__content">
            <p className="location-map__text">
              Positioned at the nexus of the Bandra-Worli Sea Link and BKC,
              Raymond Realty offers seamless connectivity to South
              Mumbai, Bandra and the International Airport.
            </p>
            <p className="location-map__text">
              A location that brings the city closer while keeping the sea
              within view.
            </p>
            <p className="location-map__place">Mahim, Mumbai</p>
          </div>
        </div>
      </div>
    </section>
  );
}
