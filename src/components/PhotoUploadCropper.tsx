import React, { useRef, useState } from 'react';
import {
  Upload,
  RotateCcw,
  ZoomIn,
  Move,
  Square,
  Circle,
  UserCheck,
  Trash2,
} from 'lucide-react';
import { PhotoShape } from '../types/fundraising';

interface PhotoUploadCropperProps {
  photoUrl: string;
  isCustomPhoto: boolean;
  fullName: string;
  zoom: number;
  offsetX: number;
  offsetY: number;
  frameShape: PhotoShape;
  onFileSelect: (file: File) => void;
  onResetToSample: () => void;
  onRemovePhoto: () => void;
  onZoomChange: (zoom: number) => void;
  onOffsetChange: (x: number, y: number) => void;
  onFrameShapeChange: (shape: PhotoShape) => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IVC';
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export const PhotoUploadCropper: React.FC<PhotoUploadCropperProps> = ({
  photoUrl,
  isCustomPhoto,
  fullName,
  zoom,
  offsetX,
  offsetY,
  frameShape,
  onFileSelect,
  onResetToSample,
  onRemovePhoto,
  onZoomChange,
  onOffsetChange,
  onFrameShapeChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startOffsetX: number;
    startOffsetY: number;
  } | null>(null);

  const hasPhoto = Boolean(photoUrl && photoUrl.trim().length > 0);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid JPG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg('Image must be smaller than 15MB.');
      return;
    }
    setErrorMsg(null);
    onFileSelect(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    handleFiles(e.dataTransfer.files);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasPhoto) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startOffsetX: offsetX,
      startOffsetY: offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.clientX;
    const dy = e.clientY - dragStartRef.current.clientY;
    const nextX = Math.max(-100, Math.min(100, dragStartRef.current.startOffsetX + dx * 1.4));
    const nextY = Math.max(-100, Math.min(100, dragStartRef.current.startOffsetY + dy * 1.4));
    onOffsetChange(Math.round(nextX), Math.round(nextY));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragStartRef.current = null;
    }
  };

  const resetAlignment = () => {
    onZoomChange(1);
    onOffsetChange(0, 0);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <label className="block text-sm font-semibold text-[#1E293B]">
          Profile Photograph
        </label>
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => onFrameShapeChange('rounded')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              frameShape === 'rounded'
                ? 'bg-white text-[#064E3B] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Square className="w-3.5 h-3.5" />
            Square
          </button>
          <button
            type="button"
            onClick={() => onFrameShapeChange('circle')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              frameShape === 'circle'
                ? 'bg-white text-[#064E3B] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Circle className="w-3.5 h-3.5" />
            Circle
          </button>
        </div>
      </div>

      {/* Drag & Drop Upload + Interactive Thumbnail Cropper */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingFile(true);
        }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={handleDrop}
        className={`rounded-xl border border-dashed p-4 transition-colors ${
          isDraggingFile
            ? 'border-[#064E3B] bg-[#A3CE00]/15'
            : 'border-[#CBD5BE] bg-[#F8FAF2] hover:border-[#89B000]'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-center gap-4">
          {/* Interactive Pan Preview Thumbnail */}
          <div className="shrink-0 flex flex-col items-center gap-1.5">
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              title={hasPhoto ? 'Drag to adjust photo framing' : 'Monogram fallback active'}
              className={`relative w-24 h-24 overflow-hidden border-2 border-[#89B000] bg-[#064E3B] select-none touch-none flex items-center justify-center ${
                hasPhoto ? 'cursor-grab active:cursor-grabbing' : ''
              } ${frameShape === 'circle' ? 'rounded-full' : 'rounded-xl'}`}
            >
              {hasPhoto ? (
                <img
                  src={photoUrl}
                  alt="Camper crop preview"
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-cover pointer-events-none select-none"
                  style={{
                    transform: `translate(${offsetX * 0.25}%, ${offsetY * 0.25}%) scale(${zoom})`,
                    transformOrigin: 'center center',
                  }}
                />
              ) : (
                <span className="font-display text-2xl font-extrabold text-white tracking-tight">
                  {getInitials(fullName)}
                </span>
              )}
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
              <Move className="w-3 h-3" />
              {hasPhoto ? 'Drag to center face' : 'Initials monogram'}
            </span>
          </div>

          {/* Upload Trigger & Actions */}
          <div className="flex-1 text-center sm:text-left space-y-2.5">
            <div>
              <p className="text-sm font-medium text-[#232721]">
                {!hasPhoto
                  ? 'No photo selected (using initials)'
                  : isCustomPhoto
                  ? 'Photo loaded locally'
                  : 'Using sample portrait'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Drag and drop JPG or PNG here, or choose a photo from your device.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  handleFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#064E3B] hover:bg-[#053B2C] rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {hasPhoto && isCustomPhoto ? 'Replace Photo' : 'Upload Photo'}
              </button>

              {(!hasPhoto || isCustomPhoto) && (
                <button
                  type="button"
                  onClick={onResetToSample}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#232721] bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  Use Sample
                </button>
              )}

              {hasPhoto && (
                <button
                  type="button"
                  onClick={onRemovePhoto}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        {errorMsg && (
          <p className="mt-3 text-xs font-medium text-red-600" role="alert">
            {errorMsg}
          </p>
        )}
      </div>

      {/* Zoom & Fine Alignment Sliders */}
      {hasPhoto && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <ZoomIn className="w-3.5 h-3.5 text-[#064E3B]" />
                Zoom
              </span>
              <span className="font-mono tabular-nums text-slate-500">
                {zoom.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={2.4}
              step={0.05}
              value={zoom}
              onChange={(e) => onZoomChange(parseFloat(e.target.value))}
              aria-label="Photo zoom"
              className="w-full ivc-slider"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600">Vertical Position</span>
              <button
                type="button"
                onClick={resetAlignment}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#064E3B] hover:text-[#D97706] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Center
              </button>
            </div>
            <input
              type="range"
              min={-100}
              max={100}
              step={1}
              value={offsetY}
              onChange={(e) => onOffsetChange(offsetX, parseInt(e.target.value, 10))}
              aria-label="Vertical photo position"
              className="w-full ivc-slider"
            />
          </div>
        </div>
      )}
    </div>
  );
};
