import React, { useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
} from '@vis.gl/react-google-maps';
import { MapPin } from 'lucide-react';

interface ShopGoogleMapProps {
  shopName: string;
  address: string;
  hours: string;
  lat: number;
  lng: number;
  directionsUrl: string;
}

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

export const ShopGoogleMap: React.FC<ShopGoogleMapProps> = ({
  shopName,
  address,
  hours,
  lat,
  lng,
  directionsUrl,
}) => {
  const [infoOpen, setInfoOpen] = useState(false);
  const [mapMode, setMapMode] = useState<'roadmap' | 'hybrid'>('roadmap');

  const position = { lat, lng };

  if (!MAPS_API_KEY) {
    return (
      <div className="h-full min-h-[360px] bg-[#F4EFE6] border border-[#E5DDD0] flex flex-col items-center justify-center p-6 text-center gap-3">
        <MapPin className="w-8 h-8 text-[#0B2E8A]" />
        <p className="text-base font-bold text-[#1F1D1A]">{shopName}</p>
        <p className="text-sm text-[#5C544B] max-w-sm">{address}</p>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center px-6 py-2.5 bg-[#0B2E8A] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#072063] transition-colors"
        >
          Open in Google Maps
        </a>
      </div>
    );
  }

  return (
    <div className="relative h-[360px] lg:h-full min-h-[420px] border border-[#E5DDD0] bg-[#F4EFE6] overflow-hidden">
      {/* Street / Satellite toggle */}
      <div
        role="group"
        aria-label="Map view mode"
        className="absolute top-3 left-3 z-10 inline-flex bg-white border border-[#D8CFC0] overflow-hidden"
      >
        <button
          type="button"
          onClick={() => setMapMode('roadmap')}
          className={`px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
            mapMode === 'roadmap'
              ? 'bg-[#0B2E8A] text-white'
              : 'text-[#1F1D1A] hover:bg-[#F8F4EC]'
          }`}
        >
          Street
        </button>
        <button
          type="button"
          onClick={() => setMapMode('hybrid')}
          className={`px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
            mapMode === 'hybrid'
              ? 'bg-[#0B2E8A] text-white'
              : 'text-[#1F1D1A] hover:bg-[#F8F4EC]'
          }`}
        >
          Satellite
        </button>
      </div>

      <APIProvider apiKey={MAPS_API_KEY} language="en" region="IN">
        <GoogleMap
          style={{ width: '100%', height: '100%' }}
          defaultCenter={position}
          defaultZoom={16}
          mapId="DEMO_MAP_ID"
          mapTypeId={mapMode}
          gestureHandling="cooperative"
          mapTypeControl={false}
          streetViewControl={true}
          fullscreenControl={true}
          zoomControl={true}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        >
          <AdvancedMarker
            position={position}
            title={shopName}
            onClick={() => setInfoOpen((v) => !v)}
          >
            <Pin
              background="#0B2E8A"
              borderColor="#FFFFFF"
              glyphColor="#F5D68B"
            />
          </AdvancedMarker>

          {infoOpen && (
            <InfoWindow
              position={position}
              pixelOffset={[0, -38]}
              maxWidth={260}
              onCloseClick={() => setInfoOpen(false)}
              headerContent={
                <span className="font-bold text-sm text-[#1F1D1A] pr-2">{shopName}</span>
              }
            >
              <div className="w-[210px] space-y-1.5 text-xs text-[#2B2620] pt-0.5 pr-1 pb-0.5">
                <p className="leading-snug">{address}</p>
                <p className="text-[#5C544B] font-medium font-num">{hours}</p>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-bold text-[#0B2E8A] hover:underline pt-0.5"
                >
                  Get Directions
                </a>
              </div>
            </InfoWindow>
          )}
        </GoogleMap>
      </APIProvider>
    </div>
  );
};
