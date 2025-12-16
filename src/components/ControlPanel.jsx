import React from 'react';
import { Eye, EyeOff, RotateCcw, Triangle, Grid, Hash } from 'lucide-react';

const ControlPanel = ({ activeCenters, toggleCenter, showEulerLine, toggleEulerLine, showGrid, toggleGrid, showAxisLabels, toggleAxisLabels, onReset, setTriangleType }) => {
    const centers = [
        { id: 'centroid', label: '重心 (Centroid)', color: 'text-orange-500', border: 'border-orange-500', bg: 'bg-orange-50' },
        { id: 'circumcenter', label: '外心 (Circumcenter)', color: 'text-emerald-500', border: 'border-emerald-500', bg: 'bg-emerald-50' },
        { id: 'incenter', label: '內心 (Incenter)', color: 'text-blue-500', border: 'border-blue-500', bg: 'bg-blue-50' },
        { id: 'orthocenter', label: '垂心 (Orthocenter)', color: 'text-purple-500', border: 'border-purple-500', bg: 'bg-purple-50' },
    ];

    const triangleTypes = [
        { id: 'equilateral', label: '等邊三角形', icon: '△' },
        { id: 'isosceles', label: '等腰三角形', icon: '▲' },
        { id: 'right', label: '直角三角形', icon: '◢' },
    ];

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-slate-800">顯示設定</h2>
                <button
                    onClick={onReset}
                    className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors"
                    title="重置三角形"
                >
                    <RotateCcw size={20} />
                </button>
            </div>

            {/* Triangle Type Presets */}
            <div className="mb-6">
                <h3 className="text-sm font-semibold text-slate-600 mb-3">三角形類型</h3>
                <div className="grid grid-cols-3 gap-2">
                    {triangleTypes.map((type) => (
                        <button
                            key={type.id}
                            onClick={() => setTriangleType(type.id)}
                            className="flex flex-col items-center gap-1 p-3 rounded-lg border-2 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50 transition-all duration-200"
                            title={type.label}
                        >
                            <span className="text-2xl">{type.icon}</span>
                            <span className="text-xs text-slate-600 font-medium text-center leading-tight">{type.label}</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Center Toggles */}
            <div>
                <h3 className="text-sm font-semibold text-slate-600 mb-3">四心顯示</h3>
                <div className="space-y-3">
                    {centers.map((center) => (
                        <button
                            key={center.id}
                            onClick={() => toggleCenter(center.id)}
                            className={`w-full flex items-center justify-between p-4 rounded-lg border-2 transition-all duration-200 ${activeCenters[center.id]
                                ? `${center.border} ${center.bg}`
                                : 'border-slate-200 hover:border-slate-300'
                                }`}
                        >
                            <div className="flex items-center gap-3">
                                <div className={`w-3 h-3 rounded-full ${activeCenters[center.id] ? center.color.replace('text', 'bg') : 'bg-slate-300'}`} />
                                <span className={`font-medium ${activeCenters[center.id] ? 'text-slate-800' : 'text-slate-500'}`}>
                                    {center.label}
                                </span>
                            </div>
                            {activeCenters[center.id] ? (
                                <Eye size={20} className={center.color} />
                            ) : (
                                <EyeOff size={20} className="text-slate-400" />
                            )}
                        </button>
                    ))}

                    <div className="pt-2 border-t border-slate-100 mt-2 space-y-2">
                        <button
                            onClick={toggleEulerLine}
                            className={`w-full flex items-center justify-between p-4 rounded-lg border-2 transition-all duration-200 ${showEulerLine
                                ? 'border-red-500 bg-red-50'
                                : 'border-slate-200 hover:border-slate-300'
                                }`}
                        >
                            <div className="flex items-center gap-3">
                                <div className={`w-3 h-3 rounded-full ${showEulerLine ? 'bg-red-500' : 'bg-slate-300'}`} />
                                <span className={`font-medium ${showEulerLine ? 'text-slate-800' : 'text-slate-500'}`}>
                                    歐拉線 (Euler Line)
                                </span>
                            </div>
                            {showEulerLine ? (
                                <Eye size={20} className="text-red-500" />
                            ) : (
                                <EyeOff size={20} className="text-slate-400" />
                            )}
                        </button>

                        <button
                            onClick={toggleGrid}
                            className={`w-full flex items-center justify-between p-4 rounded-lg border-2 transition-all duration-200 ${showGrid
                                ? 'border-indigo-500 bg-indigo-50'
                                : 'border-slate-200 hover:border-slate-300'
                                }`}
                        >
                            <div className="flex items-center gap-3">
                                <Grid size={20} className={showGrid ? 'text-indigo-500' : 'text-slate-400'} />
                                <span className={`font-medium ${showGrid ? 'text-slate-800' : 'text-slate-500'}`}>
                                    網格 (Grid & Snap)
                                </span>
                            </div>
                            <div className={`w-10 h-6 flex items-center rounded-full p-1 duration-300 ease-in-out ${showGrid ? 'bg-indigo-500' : 'bg-slate-300'}`}>
                                <div className={`bg-white w-4 h-4 rounded-full shadow-md transform duration-300 ease-in-out ${showGrid ? 'translate-x-4' : ''}`} />
                            </div>
                        </button>

                        {/* Axis Labels Toggle - Only show if Grid is enabled or always? User simplified request: "on/off button". Let's show it always or under grid. */}
                        {showGrid && (
                            <button
                                onClick={toggleAxisLabels}
                                className={`w-full flex items-center justify-between p-3 rounded-lg border ml-2 w-[calc(100%-0.5rem)] transition-all duration-200 ${showAxisLabels
                                    ? 'border-slate-400 bg-slate-100 text-slate-800'
                                    : 'border-slate-200 text-slate-500 hover:bg-slate-50'
                                    }`}
                            >
                                <div className="flex items-center gap-2 text-sm">
                                    <Hash size={16} className={showAxisLabels ? 'text-slate-700' : 'text-slate-400'} />
                                    <span className="font-medium">顯示座標數值 (Values)</span>
                                </div>
                                {showAxisLabels ? (
                                    <Eye size={16} className="text-slate-600" />
                                ) : (
                                    <EyeOff size={16} className="text-slate-400" />
                                )}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default React.memo(ControlPanel);
