
import React, { useState, useRef, useEffect } from 'react';
import { Upload, Camera, Download, ChevronRight, Check, Image as ImageIcon, Printer, Settings, Maximize2, Trash2, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, MousePointer2, RotateCcw, CheckSquare } from 'lucide-react';
import { PhotoStandard, StandardConfig, ComplianceResult, PaperSize, ImageAdjustments, AIToolType, SheetItem } from './types';
import { PHOTO_STANDARDS, PAPER_SIZES } from './constants';
import { PhotoCropper } from './components/PhotoCropper';
import { ComplianceBadge } from './components/ComplianceBadge';
import { getCroppedImg, calculateSheetLayout, drawSheetFromItems, getPaperDimensionsPx, SheetOptions } from './utils/canvasUtils';
import { checkPhotoCompliance, processImageWithAI } from './services/geminiService';
import { Area } from 'react-easy-crop';

enum Step {
  UPLOAD,
  CROP,
  PREVIEW
}

interface LayoutConfig {
  id: string;
  label: string;
  options: SheetOptions;
}

const LAYOUTS: LayoutConfig[] = [
  { id: '12_grid', label: '12 Photos (Auto-Fit 3x4 Grid)', options: { forceCols: 3, maxCount: 12, autoScale: true } },
  { id: '3_photos', label: '3 Photos Fixed', options: { maxCount: 3 } },
  { id: 'auto', label: 'Auto Fill (Max Photos)', options: {} },
  { id: '2_col', label: '2 Columns', options: { forceCols: 2 } },
  { id: '3_col', label: '3 Columns', options: { forceCols: 3 } },
  { id: '4_col', label: '4 Columns', options: { forceCols: 4 } },
  { id: '8_photos', label: '8 Photos Fixed', options: { maxCount: 8 } },
];

const DEFAULT_ADJUSTMENTS: ImageAdjustments = {
  brightness: 1,
  contrast: 1,
  saturation: 1,
  sharpness: 0
};

export default function App() {
  const [step, setStep] = useState<Step>(Step.UPLOAD);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [croppedImage, setCroppedImage] = useState<string | null>(null);
  
  // Sheet State
  const [sheetItems, setSheetItems] = useState<SheetItem[]>([]);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [paperDimensions, setPaperDimensions] = useState({ width: 0, height: 0 });
  
  // Settings
  const [selectedStandard, setSelectedStandard] = useState<StandardConfig>(PHOTO_STANDARDS[PhotoStandard.US]);
  const [selectedPaperSize, setSelectedPaperSize] = useState<PaperSize>(PAPER_SIZES[0]); // 4x6 Inch
  const [selectedLayout, setSelectedLayout] = useState<LayoutConfig>(LAYOUTS[0]); 
  const [rotatePaper, setRotatePaper] = useState(false);
  const [tightFit, setTightFit] = useState(true); 
  
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [imageAdjustments, setImageAdjustments] = useState<ImageAdjustments>(DEFAULT_ADJUSTMENTS);
  
  // AI State
  const [analyzing, setAnalyzing] = useState(false);
  const [processingAI, setProcessingAI] = useState(false);
  const [complianceResult, setComplianceResult] = useState<ComplianceResult | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const imageDataUrl = await readFile(file);
      setImageSrc(imageDataUrl);
      setStep(Step.CROP);
      // Reset state
      setComplianceResult(null);
      setCroppedImage(null);
      setImageAdjustments(DEFAULT_ADJUSTMENTS);
      setSheetItems([]);
      setSelectedItemIds([]);
    }
  };

  const readFile = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.addEventListener('load', () => resolve(reader.result as string));
      reader.readAsDataURL(file);
    });
  };

  const handleCropComplete = (areaPixels: Area) => {
    setCroppedAreaPixels(areaPixels);
  };

  const handleRunAITool = async (type: AIToolType, color?: string) => {
      if (!imageSrc) return;
      
      setProcessingAI(true);
      try {
          const resultImage = await processImageWithAI(imageSrc, type, color);
          setImageSrc(resultImage);
          setImageAdjustments(DEFAULT_ADJUSTMENTS);
      } catch (e: any) {
          console.error("AI Tool Failed", e);
          alert(e.message || "AI Processing Failed. Please check your API Key and permissions.");
      } finally {
          setProcessingAI(false);
      }
  };

  const runComplianceCheck = async () => {
    if (!imageSrc || !croppedAreaPixels) return;
    
    setAnalyzing(true);
    try {
        const tempCrop = await getCroppedImg(imageSrc, croppedAreaPixels, 0, undefined, imageAdjustments);
        const result = await checkPhotoCompliance(tempCrop);
        setComplianceResult(result);
    } catch (e) {
        console.error(e);
    } finally {
        setAnalyzing(false);
    }
  };

  const handleGenerateSheet = async () => {
    if (!imageSrc || !croppedAreaPixels) return;
    
    try {
        const cropped = await getCroppedImg(imageSrc, croppedAreaPixels, 0, undefined, imageAdjustments);
        setCroppedImage(cropped);
        
        // Calculate items and dimensions
        const items = calculateSheetLayout(
          cropped, 
          selectedStandard, 
          selectedPaperSize, 
          {
            ...selectedLayout.options,
            rotatePaper,
            tightFit
          }
        );
        const dims = getPaperDimensionsPx(selectedPaperSize, rotatePaper);
        
        setSheetItems(items);
        setPaperDimensions(dims);
        setSelectedItemIds([]);
        setStep(Step.PREVIEW);
    } catch (e) {
        console.error("Failed to generate sheet", e);
    }
  };

  // --- Interactive Sheet Logic ---

  const handleMoveItem = (dx: number, dy: number) => {
    if (selectedItemIds.length === 0) return;
    
    setSheetItems(prev => prev.map(item => {
        if (selectedItemIds.includes(item.id)) {
            return {
                ...item,
                x: item.x + dx,
                y: item.y + dy
            };
        }
        return item;
    }));
  };

  const handleDeleteItem = () => {
    if (selectedItemIds.length === 0) return;
    setSheetItems(prev => prev.filter(item => !selectedItemIds.includes(item.id)));
    setSelectedItemIds([]);
  };

  const handleSelectAll = () => {
      setSelectedItemIds(sheetItems.map(item => item.id));
  };
  
  const handleResetLayout = () => {
      // Re-run generation logic with current settings
      if (!croppedImage) return;
       const items = calculateSheetLayout(
          croppedImage, 
          selectedStandard, 
          selectedPaperSize, 
          {
            ...selectedLayout.options,
            rotatePaper,
            tightFit
          }
        );
        setSheetItems(items);
        setSelectedItemIds([]);
  };

  // --- Final Output Handlers ---

  const handleDownload = async () => {
    if (sheetItems.length === 0) return;
    
    const finalSheetDataUrl = await drawSheetFromItems(sheetItems, selectedPaperSize, rotatePaper);
    
    const link = document.createElement('a');
    link.download = `passport-photos-${selectedStandard.id}-HD-300DPI.jpg`;
    link.href = finalSheetDataUrl;
    link.click();
  };

  const handlePrint = async () => {
    if (sheetItems.length === 0) return;

    const finalSheetDataUrl = await drawSheetFromItems(sheetItems, selectedPaperSize, rotatePaper);

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Print Passport Photos</title>
            <style>
              body { 
                margin: 0; 
                padding: 0; 
                background-color: #f0f0f0; 
                display: flex; 
                justify-content: center; 
                align-items: center; 
                min-height: 100vh; 
              }
              img { 
                max-width: 100%; 
                box-shadow: 0 0 15px rgba(0,0,0,0.1); 
              }
              @media print {
                body { 
                  background-color: white; 
                  display: block; 
                  height: auto; 
                }
                img { 
                  width: 100%; 
                  height: 100%; 
                  box-shadow: none; 
                  object-fit: contain; 
                }
                @page { 
                  margin: 0; 
                }
              }
            </style>
          </head>
          <body>
            <img src="${finalSheetDataUrl}" onload="setTimeout(() => window.print(), 300)" />
          </body>
        </html>
      `);
      printWindow.document.close();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setStep(Step.UPLOAD)}>
            <div className="bg-indigo-600 p-2 rounded-lg">
                <Camera className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">PassportPro <span className="text-indigo-600">AI</span></h1>
          </div>
          <nav className="flex items-center gap-2 text-sm font-medium text-slate-500">
             <span className={step === Step.UPLOAD ? "text-indigo-600" : ""}>Upload</span>
             <ChevronRight className="w-4 h-4" />
             <span className={step === Step.CROP ? "text-indigo-600" : ""}>Edit</span>
             <ChevronRight className="w-4 h-4" />
             <span className={step === Step.PREVIEW ? "text-indigo-600" : ""}>Sheet</span>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow max-w-5xl mx-auto px-4 py-8 w-full">
        
        {/* Step 1: Upload */}
        {step === Step.UPLOAD && (
          <div className="max-w-xl mx-auto mt-10 text-center">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Create Perfect Passport Photos</h2>
            <p className="text-slate-600 mb-8 text-lg">
              Free, private, and compliant with international standards. <br/>
              Upload a photo to get started.
            </p>

            <div 
                onClick={() => fileInputRef.current?.click()}
                className="border-3 border-dashed border-slate-300 rounded-2xl p-12 bg-white hover:bg-slate-50 hover:border-indigo-400 transition-all cursor-pointer group shadow-sm"
            >
                <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform">
                    <Upload className="w-10 h-10 text-indigo-600" />
                </div>
                <h3 className="text-xl font-semibold text-slate-800 mb-2">Drop your image here</h3>
                <p className="text-slate-500">or click to browse from your device</p>
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    accept="image/*" 
                    className="hidden" 
                />
            </div>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
                <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100">
                    <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mb-3">
                        <Check className="w-5 h-5 text-green-600" />
                    </div>
                    <h4 className="font-semibold text-slate-900">AI Compliance</h4>
                    <p className="text-sm text-slate-500 mt-1">Checks lighting, background, and pose automatically.</p>
                </div>
                <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center mb-3">
                        <Printer className="w-5 h-5 text-blue-600" />
                    </div>
                    <h4 className="font-semibold text-slate-900">Print Ready</h4>
                    <p className="text-sm text-slate-500 mt-1">Generates standard 4x6" sheets or 4x6cm sizes.</p>
                </div>
                <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-100">
                    <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center mb-3">
                        <ImageIcon className="w-5 h-5 text-purple-600" />
                    </div>
                    <h4 className="font-semibold text-slate-900">Multi-Standard</h4>
                    <p className="text-sm text-slate-500 mt-1">Supports US (2x2"), Standard (35x45mm) and more.</p>
                </div>
            </div>
          </div>
        )}

        {/* Step 2: Crop & Check */}
        {step === Step.CROP && imageSrc && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                        <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Select Photo Size</label>
                        <select 
                            value={selectedStandard.id}
                            onChange={(e) => setSelectedStandard(PHOTO_STANDARDS[e.target.value as PhotoStandard])}
                            className="bg-slate-50 border border-slate-300 text-slate-900 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block w-full p-2.5"
                        >
                            {Object.values(PHOTO_STANDARDS).map((std) => (
                                <option key={std.id} value={std.id}>{std.label}</option>
                            ))}
                        </select>
                        <div className="text-xs text-slate-500 mt-1">
                           Dimensions: {selectedStandard.description}
                        </div>
                    </div>
                </div>

                <PhotoCropper 
                    imageSrc={imageSrc} 
                    standard={selectedStandard} 
                    onCropComplete={handleCropComplete}
                    adjustments={imageAdjustments}
                    onAdjustmentsChange={setImageAdjustments}
                    onRunAITool={handleRunAITool}
                    isProcessingAI={processingAI}
                />
            </div>

            <div className="space-y-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="text-lg font-bold text-slate-900 mb-4">Compliance Check</h3>
                    <ComplianceBadge 
                        loading={analyzing} 
                        result={complianceResult} 
                        onCheck={runComplianceCheck}
                    />
                </div>

                <div className="bg-slate-900 p-6 rounded-xl shadow-lg text-white">
                    <div className="flex items-center gap-2 mb-4">
                      <Settings className="w-5 h-5 text-indigo-400" />
                      <h3 className="text-lg font-bold">Print Settings</h3>
                    </div>
                    
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Paper Size</label>
                            <select
                                value={selectedPaperSize.id}
                                onChange={(e) => {
                                    const size = PAPER_SIZES.find(p => p.id === e.target.value);
                                    if(size) setSelectedPaperSize(size);
                                }}
                                className="bg-slate-800 border-slate-700 text-white text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block w-full p-2.5"
                            >
                                {PAPER_SIZES.map((size) => (
                                    <option key={size.id} value={size.id}>
                                        {size.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Sheet Layout</label>
                            <select
                                value={selectedLayout.id}
                                onChange={(e) => {
                                    const layout = LAYOUTS.find(l => l.id === e.target.value);
                                    if(layout) setSelectedLayout(layout);
                                }}
                                className="bg-slate-800 border-slate-700 text-white text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block w-full p-2.5"
                            >
                                {LAYOUTS.map((layout) => (
                                    <option key={layout.id} value={layout.id}>
                                        {layout.label}
                                    </option>
                                ))}
                            </select>
                            {selectedLayout.options.autoScale && (
                                <p className="text-xs text-indigo-300 mt-1 flex items-center gap-1">
                                    <Maximize2 className="w-3 h-3" />
                                    Photos will be scaled to fit grid.
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col gap-3 mt-2 bg-slate-800/50 p-3 rounded-lg">
                            <div className="flex items-center">
                                <input
                                    id="rotate-paper"
                                    type="checkbox"
                                    checked={rotatePaper}
                                    onChange={(e) => setRotatePaper(e.target.checked)}
                                    className="w-4 h-4 text-indigo-600 bg-slate-800 border-slate-600 rounded focus:ring-indigo-500 ring-offset-slate-900"
                                />
                                <label htmlFor="rotate-paper" className="ml-2 text-sm font-medium text-slate-300">
                                    Rotate Paper (Landscape)
                                </label>
                            </div>
                            
                            <div className="flex items-center">
                                <input
                                    id="tight-fit"
                                    type="checkbox"
                                    checked={tightFit}
                                    onChange={(e) => setTightFit(e.target.checked)}
                                    className="w-4 h-4 text-indigo-600 bg-slate-800 border-slate-600 rounded focus:ring-indigo-500 ring-offset-slate-900"
                                />
                                <label htmlFor="tight-fit" className="ml-2 text-sm font-medium text-slate-300 flex items-center gap-2">
                                    Minimize Margins
                                    <span className="text-xs bg-indigo-900 text-indigo-200 px-1.5 rounded">Fit More</span>
                                </label>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 pt-6 border-t border-slate-700">
                        <button 
                            onClick={handleGenerateSheet}
                            disabled={analyzing || processingAI}
                            className="w-full bg-white hover:bg-indigo-50 text-indigo-900 font-bold py-3 px-4 rounded-lg shadow-lg transition-all transform hover:translate-y-[-1px] flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            Create Sheet
                            <ChevronRight className="w-5 h-5" />
                        </button>
                        <button 
                            onClick={() => setStep(Step.UPLOAD)}
                            className="w-full mt-3 py-2 text-sm text-slate-400 hover:text-white transition-colors"
                        >
                            Cancel & Upload New
                        </button>
                    </div>
                </div>
            </div>
          </div>
        )}

        {/* Step 3: Preview & Interactive Edit */}
        {step === Step.PREVIEW && (
            <div className="max-w-4xl mx-auto">
                <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
                    <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50">
                        <div>
                            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                                <MousePointer2 className="w-5 h-5 text-indigo-600" />
                                Adjust Layout
                            </h2>
                            <p className="text-sm text-slate-500">Select photos to move or delete. Use arrows to shift.</p>
                        </div>
                        
                        <div className="flex items-center gap-2">
                            <button
                                onClick={handleSelectAll}
                                className="flex items-center gap-2 px-3 py-2 text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 font-medium text-sm"
                                title="Select All Photos"
                            >
                                <CheckSquare className="w-4 h-4" />
                                Select All
                            </button>

                            <button
                                onClick={handleDeleteItem}
                                disabled={selectedItemIds.length === 0}
                                className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed"
                                title="Delete Selected"
                            >
                                <Trash2 className="w-5 h-5" />
                            </button>
                            <div className="h-6 w-px bg-slate-300 mx-1"></div>
                            <div className="grid grid-cols-3 gap-1">
                                <div></div>
                                <button 
                                    onClick={() => handleMoveItem(0, -10)} 
                                    disabled={selectedItemIds.length === 0}
                                    className="p-1 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-50"
                                >
                                    <ArrowUp className="w-4 h-4" />
                                </button>
                                <div></div>
                                <button 
                                    onClick={() => handleMoveItem(-10, 0)}
                                    disabled={selectedItemIds.length === 0}
                                    className="p-1 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-50"
                                >
                                    <ArrowLeft className="w-4 h-4" />
                                </button>
                                <button 
                                    onClick={() => handleMoveItem(0, 10)}
                                    disabled={selectedItemIds.length === 0}
                                    className="p-1 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-50"
                                >
                                    <ArrowDown className="w-4 h-4" />
                                </button>
                                <button 
                                    onClick={() => handleMoveItem(10, 0)}
                                    disabled={selectedItemIds.length === 0}
                                    className="p-1 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-50"
                                >
                                    <ArrowRight className="w-4 h-4" />
                                </button>
                            </div>
                            <div className="h-6 w-px bg-slate-300 mx-1"></div>
                             <button
                                onClick={handleResetLayout}
                                className="p-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
                                title="Reset Layout"
                            >
                                <RotateCcw className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    <div className="p-8 bg-slate-200 overflow-auto flex justify-center min-h-[500px]">
                        {/* Virtual Paper Container */}
                        <div 
                            className="bg-white shadow-2xl relative transition-all duration-300 ease-in-out"
                            style={{
                                width: paperDimensions.width,
                                height: paperDimensions.height,
                                transform: 'scale(0.5)', // Scale down to fit screen visually
                                transformOrigin: 'top center',
                                marginBottom: -(paperDimensions.height * 0.5) + 40 // Compensate for scale space
                            }}
                            onClick={() => setSelectedItemIds([])}
                        >
                            {/* Paper Background Grid (Optional for visual aid) */}
                            <div className="absolute inset-0 opacity-5" style={{backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '20px 20px'}}></div>

                            {sheetItems.map((item) => {
                                const isSelected = selectedItemIds.includes(item.id);
                                return (
                                <div
                                    key={item.id}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedItemIds([item.id]);
                                    }}
                                    className={`absolute cursor-pointer transition-shadow hover:shadow-lg ${isSelected ? 'ring-8 ring-indigo-500 z-10' : 'hover:ring-4 hover:ring-indigo-300'}`}
                                    style={{
                                        left: item.x,
                                        top: item.y,
                                        width: item.width,
                                        height: item.height,
                                        backgroundImage: `url(${item.imageSrc})`,
                                        backgroundSize: 'cover',
                                        border: '2px solid black' // The actual printed border
                                    }}
                                >
                                    {/* Selected Indicator Overlay */}
                                    {isSelected && selectedItemIds.length === 1 && (
                                        <div className="absolute inset-0 bg-indigo-500/10 flex items-center justify-center">
                                            <div className="bg-indigo-600 text-white text-[20px] px-2 py-1 rounded shadow">
                                                Selected
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )})}
                        </div>
                    </div>

                    <div className="bg-white p-6 border-t border-slate-200">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto">
                            <button 
                                onClick={handlePrint}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 px-6 rounded-xl shadow-lg shadow-blue-200 transition-all flex items-center justify-center gap-3"
                            >
                                <Printer className="w-5 h-5" />
                                Print Sheet
                            </button>
                            <button 
                                onClick={handleDownload}
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 px-6 rounded-xl shadow-lg shadow-indigo-200 transition-all flex items-center justify-center gap-3"
                            >
                                <Download className="w-5 h-5" />
                                Download JPEG (HD-300DPI)
                            </button>
                        </div>
                         <button 
                            onClick={() => setStep(Step.CROP)}
                            className="block w-full text-center mt-4 text-slate-500 hover:text-slate-800 text-sm font-medium"
                        >
                            Back to Editing
                        </button>
                    </div>
                </div>
            </div>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-8 mt-12">
        <div className="max-w-5xl mx-auto px-4 text-center text-slate-400 text-sm">
            <p>&copy; {new Date().getFullYear()} PassportPro AI. Not affiliated with any government agency.</p>
            <p className="mt-2">Photos are processed locally in your browser when possible.</p>
        </div>
      </footer>
    </div>
  );
}
