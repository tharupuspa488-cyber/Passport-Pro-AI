
import React, { useState, useCallback } from 'react';
import Cropper, { Area, Point } from 'react-easy-crop';
import { ZoomIn, ZoomOut, RotateCw, Wand2, Sliders, Crop as CropIcon, Trash2, Zap, Palette, Sparkles, Activity, Droplet, Hammer, Shirt, Brush, Scissors, Footprints, Image as ImageIcon } from 'lucide-react';
import { StandardConfig, ImageAdjustments, AIToolType } from '../types';

interface PhotoCropperProps {
  imageSrc: string;
  standard: StandardConfig;
  adjustments: ImageAdjustments;
  onAdjustmentsChange: (adj: ImageAdjustments) => void;
  onCropComplete: (croppedAreaPixels: Area) => void;
  onRunAITool: (type: AIToolType, option?: string) => void;
  isProcessingAI: boolean;
}

type Tab = 'CROP' | 'ADJUST' | 'AI';

export const PhotoCropper: React.FC<PhotoCropperProps> = ({ 
    imageSrc, 
    standard, 
    onCropComplete, 
    adjustments, 
    onAdjustmentsChange,
    onRunAITool,
    isProcessingAI
}) => {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [activeTab, setActiveTab] = useState<Tab>('CROP');
  
  // Tool States
  const [selectedBgColor, setSelectedBgColor] = useState('white');
  const [repairMode, setRepairMode] = useState('general'); // general, scratches, noise
  const [outfitColor, setOutfitColor] = useState('navy');
  const [makeupGender, setMakeupGender] = useState('female');

  const onCropChange = (crop: Point) => {
    setCrop(crop);
  };

  const onCropCompleteHandler = useCallback((_: Area, croppedAreaPixels: Area) => {
    onCropComplete(croppedAreaPixels);
  }, [onCropComplete]);

  // Create CSS filter string for preview
  const filterStyle = `brightness(${adjustments.brightness}) contrast(${adjustments.contrast}) saturate(${adjustments.saturation})`;

  const bgColors = [
    { name: 'White', value: 'white', class: 'bg-white border-slate-200' },
    { name: 'Light Blue', value: 'light blue', class: 'bg-blue-100 border-blue-200' },
    { name: 'Blue', value: 'blue', class: 'bg-blue-600 border-blue-700' },
    { name: 'Light Grey', value: 'light grey', class: 'bg-slate-200 border-slate-300' },
    { name: 'Red', value: 'red', class: 'bg-red-600 border-red-700' },
  ];

  const outfitColors = [
    { name: 'Navy', value: 'navy', class: 'bg-slate-800 border-slate-900' },
    { name: 'Black', value: 'black', class: 'bg-black border-slate-700' },
    { name: 'Grey', value: 'grey', class: 'bg-gray-500 border-gray-600' },
    { name: 'Blue', value: 'blue', class: 'bg-blue-600 border-blue-700' },
    { name: 'Beige', value: 'beige', class: 'bg-[#f5f5dc] border-stone-300' },
    { name: 'White', value: 'white', class: 'bg-white border-slate-200' },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-900 rounded-xl overflow-hidden shadow-2xl">
      {/* Editor Area */}
      <div className="relative h-[450px] w-full bg-slate-800">
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          rotation={rotation}
          aspect={standard.aspectRatio}
          onCropChange={onCropChange}
          onCropComplete={onCropCompleteHandler}
          onZoomChange={setZoom}
          showGrid={true}
          cropShape="rect"
          style={{
            containerStyle: { background: '#0f172a' },
            mediaStyle: { filter: filterStyle }, // Apply filters to preview
            cropAreaStyle: { border: '2px solid rgba(255, 255, 255, 0.5)', boxShadow: '0 0 0 9999em rgba(0, 0, 0, 0.7)' }
          }}
        />
        
        {/* Loading Overlay */}
        {isProcessingAI && (
            <div className="absolute inset-0 bg-black/70 z-50 flex flex-col items-center justify-center text-white backdrop-blur-sm">
                <Wand2 className="w-10 h-10 animate-spin text-indigo-400 mb-3" />
                <p className="font-semibold text-lg">AI Magic in progress...</p>
                <p className="text-sm text-slate-400">Enhancing details & fixing pixels...</p>
            </div>
        )}

        {/* Overlay Guide Lines for Face */}
        {!isProcessingAI && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div 
                    className="border border-blue-400/30 rounded-full"
                    style={{
                        width: '30%',
                        height: '45%',
                        transform: `translate(${crop.x}px, ${crop.y}px) scale(${zoom})`
                    }}
                ></div>
            </div>
        )}
      </div>

      {/* Tools Panel */}
      <div className="bg-white border-t border-slate-200 flex flex-col h-full">
        {/* Tabs */}
        <div className="flex border-b border-slate-200">
            <button 
                onClick={() => setActiveTab('CROP')}
                className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${activeTab === 'CROP' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50' : 'text-slate-500 hover:text-slate-700'}`}
            >
                <CropIcon className="w-4 h-4" /> Crop
            </button>
            <button 
                onClick={() => setActiveTab('ADJUST')}
                className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${activeTab === 'ADJUST' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50' : 'text-slate-500 hover:text-slate-700'}`}
            >
                <Sliders className="w-4 h-4" /> Adjust
            </button>
            <button 
                onClick={() => setActiveTab('AI')}
                className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 ${activeTab === 'AI' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50' : 'text-slate-500 hover:text-slate-700'}`}
            >
                <Wand2 className="w-4 h-4" /> AI Studio
            </button>
        </div>

        {/* Tab Content */}
        <div className="p-5 min-h-[220px]">
            {activeTab === 'CROP' && (
                <div className="space-y-4">
                     <div className="flex items-center gap-4">
                        <ZoomOut className="w-5 h-5 text-slate-400" />
                        <input
                            type="range"
                            value={zoom}
                            min={1}
                            max={3}
                            step={0.1}
                            onChange={(e) => setZoom(Number(e.target.value))}
                            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                        />
                        <ZoomIn className="w-5 h-5 text-slate-400" />
                    </div>

                    <div className="flex justify-between items-center text-sm text-slate-600 pt-2">
                        <span>Rotation</span>
                        <button 
                            onClick={() => setRotation((r) => r + 90)}
                            className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
                        >
                            <RotateCw className="w-4 h-4" /> Rotate 90°
                        </button>
                    </div>
                </div>
            )}

            {activeTab === 'ADJUST' && (
                <div className="space-y-4">
                    <div className="space-y-1">
                        <div className="flex justify-between text-xs font-medium text-slate-500">
                            <span>Brightness</span>
                            <span>{Math.round(adjustments.brightness * 100)}%</span>
                        </div>
                        <input
                            type="range"
                            min="0.5"
                            max="1.5"
                            step="0.05"
                            value={adjustments.brightness}
                            onChange={(e) => onAdjustmentsChange({...adjustments, brightness: Number(e.target.value)})}
                            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                        />
                    </div>
                    <div className="space-y-1">
                        <div className="flex justify-between text-xs font-medium text-slate-500">
                            <span>Contrast</span>
                            <span>{Math.round(adjustments.contrast * 100)}%</span>
                        </div>
                        <input
                            type="range"
                            min="0.5"
                            max="1.5"
                            step="0.05"
                            value={adjustments.contrast}
                            onChange={(e) => onAdjustmentsChange({...adjustments, contrast: Number(e.target.value)})}
                            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                        />
                    </div>
                    <div className="space-y-1">
                        <div className="flex justify-between text-xs font-medium text-slate-500">
                            <span>Saturation</span>
                            <span>{Math.round(adjustments.saturation * 100)}%</span>
                        </div>
                        <input
                            type="range"
                            min="0"
                            max="2"
                            step="0.1"
                            value={adjustments.saturation}
                            onChange={(e) => onAdjustmentsChange({...adjustments, saturation: Number(e.target.value)})}
                            className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                        />
                    </div>
                </div>
            )}

            {activeTab === 'AI' && (
                <div className="space-y-4">
                    {/* Background Tools */}
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 mb-4">
                         <div className="flex items-center justify-between mb-2">
                             <div className="flex items-center gap-1.5">
                                 <Trash2 className="w-3.5 h-3.5 text-indigo-600" />
                                 <label className="text-xs font-bold text-slate-600 uppercase">Background</label>
                             </div>
                         </div>
                         <div className="flex gap-2 justify-between flex-wrap mb-3">
                            {bgColors.map(c => (
                                <button 
                                    key={c.value}
                                    onClick={() => setSelectedBgColor(c.value)}
                                    className={`w-8 h-8 rounded-full border-2 transition-all ${c.class} ${selectedBgColor === c.value ? 'ring-2 ring-indigo-500 ring-offset-2 scale-110 shadow-sm' : 'opacity-70 hover:opacity-100'}`}
                                    title={c.name}
                                />
                            ))}
                            <label className="relative cursor-pointer group">
                                <input 
                                    type="color" 
                                    value={selectedBgColor.startsWith('#') ? selectedBgColor : '#ffffff'}
                                    onChange={(e) => setSelectedBgColor(e.target.value)}
                                    className="opacity-0 absolute inset-0 w-full h-full cursor-pointer z-10"
                                />
                                <div className={`w-8 h-8 rounded-full border-2 transition-all flex items-center justify-center bg-white border-slate-300 ${selectedBgColor.startsWith('#') ? 'ring-2 ring-indigo-500 ring-offset-2 scale-110' : 'opacity-70 group-hover:opacity-100'}`} title="Custom Color">
                                    <Palette className="w-4 h-4 text-slate-500" />
                                </div>
                            </label>
                         </div>
                         <div className="flex gap-2">
                            <button
                                onClick={() => onRunAITool(AIToolType.REMOVE_BG, selectedBgColor)}
                                disabled={isProcessingAI}
                                className="flex-grow py-2 bg-white border border-slate-200 rounded-lg hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 transition-all disabled:opacity-50 text-xs font-semibold shadow-sm"
                            >
                                Apply Color
                            </button>
                            <button
                                onClick={() => onRunAITool(AIToolType.REMOVE_BG, 'natural')}
                                disabled={isProcessingAI}
                                className="flex-grow py-2 bg-white border border-slate-200 rounded-lg hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700 transition-all disabled:opacity-50 text-xs font-semibold shadow-sm flex items-center justify-center gap-2"
                            >
                                <ImageIcon className="w-4 h-4 text-emerald-600" />
                                Natural
                            </button>
                         </div>
                    </div>

                    {/* Enhance / Retouch Tools Grid */}
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            onClick={() => onRunAITool(AIToolType.ENHANCE)}
                            disabled={isProcessingAI}
                            className="flex flex-col items-center justify-center gap-2 p-3 bg-gradient-to-br from-indigo-50 to-white border border-indigo-100 rounded-xl hover:shadow-md hover:border-indigo-300 transition-all disabled:opacity-50 group"
                        >
                            <Zap className="w-6 h-6 text-amber-500 group-hover:scale-110 transition-transform" />
                            <div className="text-center">
                                <span className="text-xs font-bold block text-slate-800">Remini Enhance</span>
                                <span className="text-[10px] text-slate-500">Ultra-HD & Unblur</span>
                            </div>
                        </button>

                        <button
                            onClick={() => onRunAITool(AIToolType.RETOUCH)}
                            disabled={isProcessingAI}
                            className="flex flex-col items-center justify-center gap-2 p-3 bg-white border border-slate-200 rounded-xl hover:bg-pink-50 hover:border-pink-200 transition-all disabled:opacity-50 group"
                        >
                            <Sparkles className="w-6 h-6 text-pink-500 group-hover:scale-110 transition-transform" />
                            <div className="text-center">
                                <span className="text-xs font-bold block text-slate-800">Face Retouch</span>
                                <span className="text-[10px] text-slate-500">Beauty & Glow</span>
                            </div>
                        </button>

                        <button
                            onClick={() => onRunAITool(AIToolType.COLORIZE)}
                            disabled={isProcessingAI}
                            className="flex flex-col items-center justify-center gap-2 p-3 bg-white border border-slate-200 rounded-xl hover:bg-blue-50 hover:border-blue-200 transition-all disabled:opacity-50 group"
                        >
                            <Palette className="w-6 h-6 text-blue-500 group-hover:scale-110 transition-transform" />
                            <div className="text-center">
                                <span className="text-xs font-bold block text-slate-800">Colorize</span>
                                <span className="text-[10px] text-slate-500">B&W to Color</span>
                            </div>
                        </button>

                        <button
                            onClick={() => onRunAITool(AIToolType.UNBLUR)}
                            disabled={isProcessingAI}
                            className="flex flex-col items-center justify-center gap-2 p-3 bg-white border border-slate-200 rounded-xl hover:bg-cyan-50 hover:border-cyan-200 transition-all disabled:opacity-50 group"
                        >
                            <Activity className="w-6 h-6 text-cyan-500 group-hover:scale-110 transition-transform" />
                            <div className="text-center">
                                <span className="text-xs font-bold block text-slate-800">Unblur</span>
                                <span className="text-[10px] text-slate-500">Fix Motion</span>
                            </div>
                        </button>

                         {/* Beauty Parlor / Makeup Section */}
                         <div className="col-span-2 bg-slate-50 rounded-xl border border-slate-200 p-3 mt-1">
                             <div className="flex items-center gap-2 mb-2">
                                <Brush className="w-4 h-4 text-rose-600" />
                                <span className="text-xs font-bold text-slate-700 uppercase">Beauty Parlor / Makeup</span>
                             </div>
                             
                             <div className="flex gap-2 mb-3">
                                <button
                                    onClick={() => setMakeupGender('female')}
                                    className={`flex-1 py-1.5 text-[10px] font-semibold uppercase rounded-md border transition-all ${makeupGender === 'female' ? 'bg-rose-100 border-rose-300 text-rose-800' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}
                                >
                                    Female Makeup
                                </button>
                                <button
                                    onClick={() => setMakeupGender('male')}
                                    className={`flex-1 py-1.5 text-[10px] font-semibold uppercase rounded-md border transition-all ${makeupGender === 'male' ? 'bg-rose-100 border-rose-300 text-rose-800' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}
                                >
                                    Male Grooming
                                </button>
                             </div>

                             <button
                                onClick={() => onRunAITool(AIToolType.MAKEUP, makeupGender)}
                                disabled={isProcessingAI}
                                className="w-full flex items-center justify-center gap-2 py-2 bg-rose-600 text-white rounded-lg hover:bg-rose-700 transition-all shadow-sm disabled:opacity-50"
                            >
                                <Wand2 className="w-4 h-4" />
                                <span className="text-xs font-bold">Apply Makeup</span>
                            </button>
                        </div>

                        {/* Hair Studio Section */}
                         <div className="col-span-2 bg-slate-50 rounded-xl border border-slate-200 p-3 mt-1">
                             <div className="flex items-center gap-2 mb-2">
                                <Scissors className="w-4 h-4 text-orange-600" />
                                <span className="text-xs font-bold text-slate-700 uppercase">Hair Studio</span>
                             </div>
                             
                             <div className="flex gap-2 mb-3">
                                <button
                                    onClick={() => onRunAITool(AIToolType.HAIR, 'black_hair')}
                                    disabled={isProcessingAI}
                                    className="flex-1 py-1.5 text-[10px] font-semibold uppercase rounded-md border transition-all bg-stone-900 border-stone-700 text-white hover:bg-black"
                                >
                                    Black Color
                                </button>
                                <button
                                    onClick={() => onRunAITool(AIToolType.HAIR, 'short')}
                                    disabled={isProcessingAI}
                                    className="flex-1 py-1.5 text-[10px] font-semibold uppercase rounded-md border transition-all bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                                >
                                    Short Cut
                                </button>
                                <button
                                    onClick={() => onRunAITool(AIToolType.HAIR, 'long')}
                                    disabled={isProcessingAI}
                                    className="flex-1 py-1.5 text-[10px] font-semibold uppercase rounded-md border transition-all bg-white border-slate-200 text-slate-600 hover:border-slate-300"
                                >
                                    Long Hair
                                </button>
                             </div>
                        </div>

                         {/* Passport Outfits Section */}
                        <div className="col-span-2 bg-slate-50 rounded-xl border border-slate-200 p-3 mt-1">
                             <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <Shirt className="w-4 h-4 text-emerald-600" />
                                    <span className="text-xs font-bold text-slate-700 uppercase">Passport Outfits</span>
                                </div>
                             </div>

                             {/* Outfit Color Selection */}
                             <div className="flex gap-2 justify-start flex-wrap mb-3 px-1">
                                {outfitColors.map(c => (
                                    <button 
                                        key={c.value}
                                        onClick={() => setOutfitColor(c.value)}
                                        className={`w-6 h-6 rounded-full border-2 transition-all ${c.class} ${outfitColor === c.value ? 'ring-2 ring-emerald-500 ring-offset-2 scale-110 shadow-sm' : 'opacity-70 hover:opacity-100'}`}
                                        title={c.name}
                                    />
                                ))}
                                <label className="relative cursor-pointer group">
                                    <input 
                                        type="color" 
                                        value={outfitColor.startsWith('#') ? outfitColor : '#000080'}
                                        onChange={(e) => setOutfitColor(e.target.value)}
                                        className="opacity-0 absolute inset-0 w-full h-full cursor-pointer z-10"
                                    />
                                    <div className={`w-6 h-6 rounded-full border-2 transition-all flex items-center justify-center bg-white border-slate-300 ${outfitColor.startsWith('#') ? 'ring-2 ring-emerald-500 ring-offset-2 scale-110' : 'opacity-70 group-hover:opacity-100'}`} title="Custom Color">
                                        <Palette className="w-3 h-3 text-slate-500" />
                                    </div>
                                </label>
                             </div>
                             
                             <div className="flex gap-2 mb-3 flex-wrap">
                                <button
                                    onClick={() => onRunAITool(AIToolType.OUTFIT, `male:${outfitColor}`)}
                                    disabled={isProcessingAI}
                                    className="flex-1 py-1.5 min-w-[80px] text-[10px] font-semibold uppercase rounded-md border transition-all bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                                >
                                    Male Suit
                                </button>
                                <button
                                    onClick={() => onRunAITool(AIToolType.OUTFIT, `female:${outfitColor}`)}
                                    disabled={isProcessingAI}
                                    className="flex-1 py-1.5 min-w-[80px] text-[10px] font-semibold uppercase rounded-md border transition-all bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                                >
                                    Female Formal
                                </button>
                                <button
                                    onClick={() => onRunAITool(AIToolType.OUTFIT, `shirt:${outfitColor}`)}
                                    disabled={isProcessingAI}
                                    className="flex-1 py-1.5 min-w-[80px] text-[10px] font-semibold uppercase rounded-md border transition-all bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                                >
                                    Casual
                                </button>
                             </div>
                             <div className="flex gap-2 mb-3 flex-wrap">
                                <button
                                    onClick={() => onRunAITool(AIToolType.OUTFIT, `male_pant:${outfitColor}`)}
                                    disabled={isProcessingAI}
                                    className="flex-1 py-1.5 min-w-[80px] text-[10px] font-semibold uppercase rounded-md border transition-all bg-white border-slate-300 text-slate-700 hover:border-emerald-300 hover:text-emerald-800"
                                >
                                    Male Pant
                                </button>
                                <button
                                    onClick={() => onRunAITool(AIToolType.OUTFIT, `female_pant:${outfitColor}`)}
                                    disabled={isProcessingAI}
                                    className="flex-1 py-1.5 min-w-[80px] text-[10px] font-semibold uppercase rounded-md border transition-all bg-white border-slate-300 text-slate-700 hover:border-emerald-300 hover:text-emerald-800"
                                >
                                    Female Pant
                                </button>
                             </div>

                             {/* Footwear Section */}
                             <div className="flex items-center gap-2 mb-2 mt-3 pt-2 border-t border-slate-100">
                                <Footprints className="w-4 h-4 text-emerald-600" />
                                <span className="text-xs font-bold text-slate-700 uppercase">Footwear</span>
                             </div>
                             <div className="flex gap-2 mb-1 flex-wrap">
                                <button
                                    onClick={() => onRunAITool(AIToolType.OUTFIT, `shoes:${outfitColor}`)}
                                    disabled={isProcessingAI}
                                    className="flex-1 py-1.5 min-w-[80px] text-[10px] font-semibold uppercase rounded-md border transition-all bg-white border-slate-300 text-slate-700 hover:border-emerald-300 hover:text-emerald-800"
                                >
                                    Shoes
                                </button>
                                <button
                                    onClick={() => onRunAITool(AIToolType.OUTFIT, `slippers:${outfitColor}`)}
                                    disabled={isProcessingAI}
                                    className="flex-1 py-1.5 min-w-[80px] text-[10px] font-semibold uppercase rounded-md border transition-all bg-white border-slate-300 text-slate-700 hover:border-emerald-300 hover:text-emerald-800"
                                >
                                    Slippers
                                </button>
                             </div>
                        </div>

                        {/* Advanced Repair Section */}
                        <div className="col-span-2 bg-slate-50 rounded-xl border border-slate-200 p-3 mt-1">
                             <div className="flex items-center gap-2 mb-2">
                                <Hammer className="w-4 h-4 text-purple-600" />
                                <span className="text-xs font-bold text-slate-700 uppercase">Old Photo Restoration</span>
                             </div>
                             
                             <div className="flex gap-2 mb-3">
                                {['general', 'scratches', 'noise'].map(mode => (
                                    <button
                                        key={mode}
                                        onClick={() => setRepairMode(mode)}
                                        className={`flex-1 py-1.5 text-[10px] font-semibold uppercase rounded-md border transition-all ${repairMode === mode ? 'bg-purple-100 border-purple-300 text-purple-800' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}
                                    >
                                        {mode}
                                    </button>
                                ))}
                             </div>

                             <button
                                onClick={() => onRunAITool(AIToolType.REPAIR, repairMode)}
                                disabled={isProcessingAI}
                                className="w-full flex items-center justify-center gap-2 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-all shadow-sm disabled:opacity-50"
                            >
                                <Wand2 className="w-4 h-4" />
                                <span className="text-xs font-bold">Start Repair ({repairMode})</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};
