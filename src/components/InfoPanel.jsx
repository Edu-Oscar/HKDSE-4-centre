import React, { useState, useEffect } from 'react';
import './InfoPanel.css';
import {
    calculateCentroid,
    calculateCircumcenter,
    calculateIncenter,
    calculateOrthocenter,
    calculateAngles,
    midpoint,
    getAltitudeFoot,
    getAngleBisectorFoot
} from '../utils/geometry';
import { Play, Square } from 'lucide-react';

const InfoPanel = ({ vertices, activeCenters, showEulerLine, setConstructionStep, constructionStep, quizState, onStartQuiz, onExitQuiz }) => {
    const [A, B, C] = vertices;
    const [expandedKey, setExpandedKey] = useState(null);

    // SVG viewBox height for coordinate conversion
    const SVG_HEIGHT = 600;
    const SVG_WIDTH = 800;
    // Scale factor for DSE-appropriate coordinates (divide by 10)
    const SCALE_FACTOR = 10;

    const toDSE = (p) => {
        if (!p) return { x: 0, y: 0 };
        const cartesianX = p.x - (SVG_WIDTH / 2);
        const cartesianY = (SVG_HEIGHT / 2) - p.y;
        return {
            x: cartesianX / SCALE_FACTOR,
            y: cartesianY / SCALE_FACTOR
        };
    };

    const formatCoord = (p) => {
        if (!p) return '(-, -)';
        const dse = toDSE(p);
        return `(${Math.round(dse.x)}, ${Math.round(dse.y)})`;
    };

    const formatFloat = (n) => {
        if (Math.abs(n) < 0.001) return '0';
        return parseFloat(n.toFixed(2)).toString();
    };

    const getLineEquation = (p1Svg, p2Svg) => {
        const p1 = toDSE(p1Svg);
        const p2 = toDSE(p2Svg);

        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;

        if (Math.abs(dx) < 0.001) {
            return `x = ${formatFloat(p1.x)}`;
        }

        const m = dy / dx;
        const c = p1.y - m * p1.x;

        const mStr = formatFloat(m);
        const cStr = formatFloat(c);
        const cPart = c >= 0 ? `+ ${cStr}` : `- ${Math.abs(c).toFixed(2)}`;

        return `y = ${mStr}x ${cPart}`;
    };

    const getPerpBisectorEq = (p1Svg, p2Svg) => {
        const mid = midpoint(p1Svg, p2Svg);
        const midDse = toDSE(mid);
        const p1Dse = toDSE(p1Svg);
        const p2Dse = toDSE(p2Svg);

        const dx = p2Dse.x - p1Dse.x;
        const dy = p2Dse.y - p1Dse.y;

        // Slope of segment
        const mSeg = dy / dx;

        // Perpendicular slope
        // If segment is horizontal (dy=0), bisector is vertical x = mid.x
        if (Math.abs(dy) < 0.001) {
            return `x = ${formatFloat(midDse.x)}`;
        }
        // If segment is vertical (dx=0), bisector is horizontal y = mid.y
        if (Math.abs(dx) < 0.001) {
            return `y = ${formatFloat(midDse.y)}`;
        }

        const mPerp = -1 / mSeg;
        const cPerp = midDse.y - mPerp * midDse.x;

        const mStr = formatFloat(mPerp);
        const cPart = cPerp >= 0 ? `+ ${formatFloat(cPerp)}` : `- ${Math.abs(cPerp).toFixed(2)}`;

        return `y = ${mStr}x ${cPart}`;
    };

    const getEquationsForCenter = (key) => {
        if (key === 'centroid') {
            const midBC = midpoint(B, C);
            const midAC = midpoint(A, C);
            const midAB = midpoint(A, B);
            return [
                { label: 'Median A', eq: getLineEquation(A, midBC) },
                { label: 'Median B', eq: getLineEquation(B, midAC) },
                { label: 'Median C', eq: getLineEquation(C, midAB) },
            ];
        }
        if (key === 'circumcenter') {
            return [
                { label: 'Perp Bisector c', eq: getPerpBisectorEq(A, B) },
                { label: 'Perp Bisector a', eq: getPerpBisectorEq(B, C) },
                { label: 'Perp Bisector b', eq: getPerpBisectorEq(A, C) },
            ];
        }
        if (key === 'orthocenter') {
            const altA = getAltitudeFoot(A, B, C);
            const altB = getAltitudeFoot(B, A, C);
            const altC = getAltitudeFoot(C, A, B);
            return [
                { label: 'Altitude A', eq: getLineEquation(A, altA) },
                { label: 'Altitude B', eq: getLineEquation(B, altB) },
                { label: 'Altitude C', eq: getLineEquation(C, altC) },
            ];
        }
        if (key === 'incenter') {
            const bisectA = getAngleBisectorFoot(A, B, C);
            const bisectB = getAngleBisectorFoot(B, A, C);
            const bisectC = getAngleBisectorFoot(C, A, B);
            return [
                { label: 'Bisector A', eq: getLineEquation(A, bisectA) },
                { label: 'Bisector B', eq: getLineEquation(B, bisectB) },
                { label: 'Bisector C', eq: getLineEquation(C, bisectC) },
            ];
        }
        return [];
    };

    const definitions = {
        centroid: {
            title: '重心 (Centroid)',
            desc: '三角形三條中線(Median)的交點。',
            prop: '性質：重心將每條中線分為 2:1。它是三角形的幾何中心。',
            calc: calculateCentroid,
        },
        circumcenter: {
            title: '外心 (Circumcenter)',
            desc: '三角形三條邊的垂直平分線(Perpendicular Bisector)的交點。',
            prop: '性質：到三個頂點的距離相等(外接圓半徑)。',
            calc: (a, b, c) => calculateCircumcenter(a, b, c)?.center,
        },
        incenter: {
            title: '內心 (Incenter)',
            desc: '三角形三條角平分線(Angle Bisector)的交點。',
            prop: '性質：到三條邊的垂直距離相等(內切圓半徑)。',
            calc: (a, b, c) => calculateIncenter(a, b, c)?.center,
        },
        orthocenter: {
            title: '垂心 (Orthocenter)',
            desc: '三角形三條高(Altitude)的交點。',
            prop: '性質：銳角三角形在內部，直角三角形在頂點，鈍角三角形在外部。',
            calc: calculateOrthocenter,
        }
    };

    // Compute angles and classify triangle type
    // Compute angles and classify triangle type
    const { angleA, angleB, angleC, triangleType } = React.useMemo(() => {
        const angles = calculateAngles(A, B, C);
        const maxAngle = Math.max(angles.angleA, angles.angleB, angles.angleC);
        let type = 'Acute';
        if (Math.abs(maxAngle - 90) < 1.0) type = 'Right';
        else if (maxAngle > 90) type = 'Obtuse';
        return { ...angles, triangleType: type };
    }, [A, B, C]);

    // Animation Loop
    useEffect(() => {
        let interval;
        if (constructionStep) {
            interval = setInterval(() => {
                setConstructionStep(prev => {
                    if (!prev) return null;

                    let maxSteps = 0;
                    switch (prev.type) {
                        case 'circumcenter': maxSteps = 18; break;
                        case 'centroid': maxSteps = 6; break;
                        case 'incenter': maxSteps = 9; break;
                        case 'orthocenter': maxSteps = 9; break;
                        default: maxSteps = 0;
                    }

                    if (prev.step >= maxSteps) return null; // End animation
                    return { ...prev, step: prev.step + 1 };
                });
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [constructionStep, setConstructionStep]);

    const handlePlayConstruction = (type) => {
        if (constructionStep && constructionStep.type === type) {
            setConstructionStep(null); // Stop
        } else {
            setConstructionStep({ type, step: 0 }); // Start
        }
    };

    return (
        <section className="info-panel glass p-6 rounded-xl shadow-lg mt-6">
            <h2 className="panel-title">幾何資訊</h2>

            {/* Vertices */}
            <div className="grid grid-cols-3 gap-4 mb-6">
                {[A, B, C].map((pt, idx) => (
                    <div key={idx} className="card vertex-card">
                        <div className="label">Vertex {['A', 'B', 'C'][idx]}</div>
                        <div className="value">{formatCoord(pt)}</div>
                    </div>
                ))}
            </div>

            {/* Angles */}
            <div className="section mb-6">
                <h3 className="subtitle font-bold text-slate-600 mb-3">內角 (Interior Angles)</h3>
                <div className="grid grid-cols-3 gap-4">
                    {[{ label: '∠A', value: angleA }, { label: '∠B', value: angleB }, { label: '∠C', value: angleC }].map((item, i) => (
                        <div key={i} className="card angle-card">
                            <div className="angle-label">{item.label}</div>
                            <div className="angle-value">{item.value.toFixed(1)}°</div>
                        </div>
                    ))}
                </div>
                <div className="summary">
                    總和: {(angleA + angleB + angleC).toFixed(1)}° (應為 180°)
                </div>
                <div className="triangle-type">
                    Triangle Type: <span className="type-badge">{triangleType}</span>
                </div>
            </div>

            {/* Active Centers Info */}
            {/* Quiz Mode Section */}
            <div className={`card mb-6 transition-colors ${quizState?.active ? 'ring-2 ring-violet-500 bg-violet-50' : 'border-dashed border-2 border-slate-300'}`}>
                <div className="flex justify-between items-center mb-3">
                    <h3 className={`text-lg font-bold ${quizState?.active ? 'text-violet-700' : 'text-slate-500'}`}>
                        {quizState?.active ? '🎯 挑戰模式進行中' : '🎮 挑戰模式 (Challenge Mode)'}
                    </h3>
                    {quizState?.active && (
                        <button
                            onClick={onExitQuiz}
                            className="text-xs px-2 py-1 bg-slate-200 hover:bg-slate-300 rounded text-slate-600 font-medium"
                        >
                            退出 (Exit)
                        </button>
                    )}
                </div>

                {!quizState?.active ? (
                    <div className="grid grid-cols-2 gap-2">
                        {[
                            { id: 'centroid', name: '猜重心' },
                            { id: 'circumcenter', name: '猜外心' },
                            { id: 'incenter', name: '猜內心' },
                            { id: 'orthocenter', name: '猜垂心' }
                        ].map(btn => (
                            <button
                                key={btn.id}
                                onClick={() => onStartQuiz(btn.id)}
                                className="px-3 py-2 bg-white border border-slate-300 rounded-md hover:bg-violet-50 hover:border-violet-300 hover:text-violet-600 transition-all text-sm font-medium text-slate-600 shadow-sm"
                            >
                                {btn.name}
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-2">
                        <p className="mb-2 text-violet-800 font-medium">
                            請在圖上點擊 <span className="font-bold underline">{definitions[quizState.target]?.title}</span> 的位置
                        </p>
                        {!quizState.showResult && (
                            <p className="text-xs text-violet-500 animate-pulse">Waiting for click...</p>
                        )}
                    </div>
                )}
            </div>

            <div className="space-y-4">
                {Object.entries(activeCenters).map(([key, isActive]) => {
                    if (!isActive) return null;
                    const def = definitions[key];
                    const coord = def.calc(A, B, C);
                    const isExpanded = expandedKey === key;
                    const equations = isExpanded ? getEquationsForCenter(key) : [];

                    return (
                        <div
                            key={key}
                            className={`card center-card ${isExpanded ? 'expanded' : ''}`}
                            onClick={() => setExpandedKey(isExpanded ? null : key)}
                        >
                            <div className="flex justify-between items-baseline mb-1">
                                <div className="flex items-center gap-2">
                                    <h4 className="center-title text-lg">{def.title}</h4>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handlePlayConstruction(key);
                                        }}
                                        className={`p-1 rounded-full hover:bg-slate-100 transition-colors ${constructionStep?.type === key ? 'text-red-500' : 'text-indigo-500'}`}
                                        title={constructionStep?.type === key ? "停止演示 (Stop)" : "播放作圖演示 (Play Construction)"}
                                    >
                                        {constructionStep?.type === key ? <Square size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
                                    </button>
                                </div>
                                <span className="center-coord">{formatCoord(coord)}</span>
                            </div>
                            <p className="center-desc">{def.desc}</p>
                            <p className="center-prop">{def.prop}</p>

                            {isExpanded && equations.length > 0 && (
                                <div className="mt-3 pt-3 border-t border-slate-200">
                                    <h5 className="text-sm font-bold text-slate-600 mb-2">直線方程式 (Equations):</h5>
                                    <div className="space-y-1">
                                        {equations.map((eq, idx) => (
                                            <div key={idx} className="flex justify-between text-sm">
                                                <span className="text-slate-500">{eq.label}:</span>
                                                <span className="font-mono font-medium text-indigo-600">{eq.eq}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}

                {showEulerLine && (
                    <div className="card center-card expanded border-red-500 bg-red-50">
                        <div className="flex justify-between items-baseline mb-1">
                            <h4 className="center-title text-lg text-red-600">歐拉線 (Euler Line)</h4>
                        </div>
                        <p className="center-desc">
                            在任何三角形中，外心(O)、重心(G)和垂心(H)共線。這條線稱為歐拉線。
                        </p>
                        <p className="center-prop mt-2">
                            <strong>性質：</strong><br />
                            1. 重心(G)位於外心(O)和垂心(H)之間。<br />
                            2. 距離比 HG : GO = 2 : 1。
                        </p>
                    </div>
                )}

                {!Object.values(activeCenters).some(Boolean) && !showEulerLine && (
                    <div className="placeholder">
                        選取上方控制項以查看四心資訊
                    </div>
                )}
            </div>
        </section >
    );
};

export default React.memo(InfoPanel);
