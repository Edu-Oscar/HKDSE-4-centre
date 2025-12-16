import React, { useRef, useState } from 'react';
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

const GeometryBoard = ({ vertices, setVertices, activeCenters, showEulerLine, showGrid, showAxisLabels, constructionStep, quizState, onSubmitGuess }) => {
    const svgRef = useRef(null);
    const groupRef = useRef(null);
    const [dragging, setDragging] = useState(null);
    const [editingVertex, setEditingVertex] = useState(null);
    const [tempCoords, setTempCoords] = useState({ x: '', y: '' });
    const [scale, setScale] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const dragStartRef = useRef({ x: 0, y: 0 }); // Mouse position
    const panStartRef = useRef({ x: 0, y: 0 }); // Pan state at start

    // SVG viewBox dimensions
    const SVG_WIDTH = 800;
    const SVG_HEIGHT = 600;

    // Scale factor for DSE-appropriate coordinates (divide by 10)
    const SCALE_FACTOR = 10;

    const handleWheel = (e) => {
        e.preventDefault();
        const delta = -e.deltaY;
        const scaleChange = delta > 0 ? 1.1 : 0.9;
        setScale(prevScale => {
            const newScale = prevScale * scaleChange;
            return Math.min(Math.max(newScale, 0.5), 5.0);
        });
    };

    const handleMouseDown = (index) => (e) => {
        e.preventDefault();
        e.stopPropagation(); // Prevent background drag
        setDragging(index);
    };

    const handleBgMouseDown = (e) => {
        if (quizState?.active && !quizState?.showResult) {
            e.preventDefault();
            const svg = svgRef.current;
            const group = groupRef.current;
            const pt = svg.createSVGPoint();
            pt.x = e.clientX;
            pt.y = e.clientY;
            const svgP = pt.matrixTransform(group.getScreenCTM().inverse());

            onSubmitGuess({ x: svgP.x, y: svgP.y });
            return;
        }

        e.preventDefault();
        setDragging('bg');
        dragStartRef.current = { x: e.clientX, y: e.clientY };
        panStartRef.current = { ...pan };
    };

    const handleVertexClick = (index) => (e) => {
        if (quizState?.active) return; // Disable vertex editing in quiz mode
        e.stopPropagation();
        // Open coordinate input modal with Cartesian coordinates
        setEditingVertex(index);
        const svgCoords = vertices[index];

        // Convert SVG to Cartesian (Origin at center)
        const cartesianX = svgCoords.x - (SVG_WIDTH / 2);
        const cartesianY = (SVG_HEIGHT / 2) - svgCoords.y;

        // Scale down
        const relativeX = cartesianX / SCALE_FACTOR;
        const relativeY = cartesianY / SCALE_FACTOR;

        setTempCoords({
            x: Math.round(relativeX).toString(),
            y: Math.round(relativeY).toString()
        });
    };

    const handleCoordSubmit = () => {
        if (editingVertex !== null) {
            const scaledX = parseFloat(tempCoords.x);
            const scaledY = parseFloat(tempCoords.y);

            if (!isNaN(scaledX) && !isNaN(scaledY)) {
                // Scale up the input coordinates
                const cartesianX = scaledX * SCALE_FACTOR;
                const cartesianY = scaledY * SCALE_FACTOR;

                // Convert Cartesian back to SVG coordinates (Origin at center)
                const svgX = cartesianX + (SVG_WIDTH / 2);
                const svgY = (SVG_HEIGHT / 2) - cartesianY;

                const newVertices = [...vertices];
                newVertices[editingVertex] = { x: svgX, y: svgY };
                setVertices(newVertices);
            }
            setEditingVertex(null);
        }
    };

    const handleCoordCancel = () => {
        setEditingVertex(null);
    };

    const handleMouseMove = (e) => {
        if (dragging === null) return;

        if (dragging === 'bg') {
            const svg = svgRef.current;
            // Get CTM of the SVG element (not the group) to map screen pixels to SVG units
            // We only care about the scale factor A (x-scale) usually, assuming square pixels
            const ctm = svg.getScreenCTM();
            // Inverse scale implies: 1 screen pixel = (1 / ctm.a) SVG units
            const scaleFactor = 1 / ctm.a;

            const dx = (e.clientX - dragStartRef.current.x) * scaleFactor;
            const dy = (e.clientY - dragStartRef.current.y) * scaleFactor;

            setPan({
                x: panStartRef.current.x + dx,
                y: panStartRef.current.y + dy
            });
            return;
        }

        const svg = svgRef.current;
        // Use groupRef for transformation to handle zoom correctly
        const group = groupRef.current;
        const pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;

        // Transform using the group's CTM (which includes scale)
        const svgP = pt.matrixTransform(group.getScreenCTM().inverse());

        let newX = svgP.x;
        let newY = svgP.y;

        // Snap to grid if enabled
        if (showGrid) {
            // Convert to DSE coords, round, convert back
            // DSE X = (x - center) / 10
            // DSE Y = (center - y) / 10
            // Inverse:
            // x = DSE X * 10 + center
            // y = center - DSE Y * 10

            const centerX = SVG_WIDTH / 2;
            const centerY = SVG_HEIGHT / 2;

            const dseX = (newX - centerX) / SCALE_FACTOR;
            const dseY = (centerY - newY) / SCALE_FACTOR;

            newX = Math.round(dseX) * SCALE_FACTOR + centerX;
            newY = centerY - Math.round(dseY) * SCALE_FACTOR;
        }

        const newVertices = [...vertices];
        newVertices[dragging] = { x: newX, y: newY };
        setVertices(newVertices);
    };

    const handleMouseUp = () => {
        setDragging(null);
    };

    const handleTouchStart = (index) => (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragging(index);
    };

    const handleBgTouchStart = (e) => {
        e.preventDefault();
        if (e.touches.length === 1) {
            setDragging('bg');
            const touch = e.touches[0];
            dragStartRef.current = { x: touch.clientX, y: touch.clientY };
            panStartRef.current = { ...pan };
        }
    };

    const handleTouchMove = (e) => {
        if (dragging === null) return;
        e.preventDefault();
        const touch = e.touches[0];

        if (dragging === 'bg') {
            const svg = svgRef.current;
            const ctm = svg.getScreenCTM();
            const scaleFactor = 1 / ctm.a;

            const dx = (touch.clientX - dragStartRef.current.x) * scaleFactor;
            const dy = (touch.clientY - dragStartRef.current.y) * scaleFactor;

            setPan({
                x: panStartRef.current.x + dx,
                y: panStartRef.current.y + dy
            });
            return;
        }

        const svg = svgRef.current;
        const group = groupRef.current;
        const pt = svg.createSVGPoint();
        pt.x = touch.clientX;
        pt.y = touch.clientY;

        const svgP = pt.matrixTransform(group.getScreenCTM().inverse());

        let newX = svgP.x;
        let newY = svgP.y;

        // Snap to grid if enabled
        if (showGrid) {
            const centerX = SVG_WIDTH / 2;
            const centerY = SVG_HEIGHT / 2;

            const dseX = (newX - centerX) / SCALE_FACTOR;
            const dseY = (centerY - newY) / SCALE_FACTOR;

            newX = Math.round(dseX) * SCALE_FACTOR + centerX;
            newY = centerY - Math.round(dseY) * SCALE_FACTOR;
        }

        const newVertices = [...vertices];
        newVertices[dragging] = { x: newX, y: newY };
        setVertices(newVertices);
    };

    const [A, B, C] = vertices;

    const { centroid, midBC, midAC, midAB, sideLengths, minSide } = React.useMemo(() => {
        const dAB = Math.sqrt((A.x - B.x) ** 2 + (A.y - B.y) ** 2);
        const dBC = Math.sqrt((B.x - C.x) ** 2 + (B.y - C.y) ** 2);
        const dAC = Math.sqrt((A.x - C.x) ** 2 + (A.y - C.y) ** 2);
        const minS = Math.min(dAB, dBC, dAC);

        return {
            centroid: calculateCentroid(A, B, C),
            midBC: midpoint(B, C),
            midAC: midpoint(A, C),
            midAB: midpoint(A, B),
            sideLengths: { a: dBC, b: dAC, c: dAB },
            minSide: minS
        };
    }, [A, B, C]);

    const circum = React.useMemo(() =>
        calculateCircumcenter(A, B, C)
        , [A, B, C]);

    const { incenter, bisectA, bisectB, bisectC } = React.useMemo(() => ({
        incenter: calculateIncenter(A, B, C),
        bisectA: getAngleBisectorFoot(A, B, C),
        bisectB: getAngleBisectorFoot(B, A, C),
        bisectC: getAngleBisectorFoot(C, A, B)
    }), [A, B, C]);

    const { orthocenter, altA, altB, altC } = React.useMemo(() => ({
        orthocenter: calculateOrthocenter(A, B, C),
        altA: getAltitudeFoot(A, B, C),
        altB: getAltitudeFoot(B, A, C),
        altC: getAltitudeFoot(C, A, B)
    }), [A, B, C]);

    const drawPerpBisector = (mid, p1, p2) => {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        // Normalize vector to ensure consistent length regardless of triangle size
        const length = Math.sqrt(dx * dx + dy * dy);
        if (length === 0) return null;

        const pdx = -dy / length;
        const pdy = dx / length;
        const scale = 1000; // Large number to reach screen edges

        return (
            <line
                x1={mid.x - pdx * scale} y1={mid.y - pdy * scale}
                x2={mid.x + pdx * scale} y2={mid.y + pdy * scale}
                stroke="#10b981" strokeWidth="1" strokeDasharray="5,5" opacity="0.6"
            />
        );
    };

    const drawAngleArc = (vertex, p1, p2, angle) => {
        // Dynamic scaling based on triangle size
        // Base size 35, minimum 15, or 1/3 of the shortest side
        const radius = Math.max(15, Math.min(35, minSide / 3.5));
        const fontSize = Math.max(10, Math.min(16, minSide / 8));

        const angle1 = Math.atan2(p1.y - vertex.y, p1.x - vertex.x) * (180 / Math.PI);
        const angle2 = Math.atan2(p2.y - vertex.y, p2.x - vertex.x) * (180 / Math.PI);

        let startAngle = angle1;
        let endAngle = angle2;

        let angleDiff = endAngle - startAngle;
        if (angleDiff > 180) angleDiff -= 360;
        if (angleDiff < -180) angleDiff += 360;

        const largeArc = Math.abs(angleDiff) > 180 ? 1 : 0;
        const sweepFlag = angleDiff > 0 ? 1 : 0;

        const x1 = vertex.x + radius * Math.cos(startAngle * Math.PI / 180);
        const y1 = vertex.y + radius * Math.sin(startAngle * Math.PI / 180);
        const x2 = vertex.x + radius * Math.cos(endAngle * Math.PI / 180);
        const y2 = vertex.y + radius * Math.sin(endAngle * Math.PI / 180);

        const midAngle = startAngle + angleDiff / 2;
        // Adjust label distance based on font size/radius
        const labelRadius = radius + fontSize * 1.2;
        const labelX = vertex.x + labelRadius * Math.cos(midAngle * Math.PI / 180);
        const labelY = vertex.y + labelRadius * Math.sin(midAngle * Math.PI / 180);

        return (
            <>
                <path
                    d={`M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} ${sweepFlag} ${x2} ${y2}`}
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth="3"
                    opacity="0.8"
                />
                {/* Hide Text Halo and Label during drag to improve performance */}
                {dragging === null && (
                    <>
                        <text
                            x={labelX}
                            y={labelY}
                            fill="none"
                            stroke="white"
                            strokeWidth="4"
                            fontSize={fontSize}
                            fontWeight="bold"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            opacity="0.9"
                        >
                            {angle.toFixed(0)}°
                        </text>
                        <text
                            x={labelX}
                            y={labelY}
                            fill="#4f46e5"
                            fontSize={fontSize}
                            fontWeight="bold"
                            textAnchor="middle"
                            dominantBaseline="middle"
                        >
                            {angle.toFixed(0)}°
                        </text>
                    </>
                )}
            </>
        );
    };

    const { angleA, angleB, angleC } = React.useMemo(() => calculateAngles(A, B, C), [A, B, C]);

    const renderAxisLabels = () => {
        if (!showGrid || !showAxisLabels) return null;

        const labels = [];
        const range = 500; // Expanded to cover pannable area
        const step = 5;
        const centerX = SVG_WIDTH / 2;
        const centerY = SVG_HEIGHT / 2;

        for (let i = -range; i <= range; i += step) {
            if (i === 0) continue; // Skip origin to handle separately or avoid clutter

            // X Axis Labels
            labels.push(
                <text
                    key={`x-${i}`}
                    x={centerX + i * SCALE_FACTOR}
                    y={centerY + 20}
                    className="text-xs select-none"
                    fill="#64748b"
                    fontSize="12"
                    textAnchor="middle"
                >
                    {i}
                </text>
            );

            // Y Axis Labels
            labels.push(
                <text
                    key={`y-${i}`}
                    x={centerX - 10}
                    y={centerY - i * SCALE_FACTOR + 4} // +4 for vertical centering
                    className="text-xs select-none"
                    fill="#64748b"
                    fontSize="12"
                    textAnchor="end"
                >
                    {i}
                </text>
            );
        }

        // Origin
        labels.push(
            <text
                key="origin"
                x={centerX - 10}
                y={centerY + 20}
                className="text-xs select-none font-bold"
                fill="#64748b"
                fontSize="12"
                textAnchor="end"
            >
                O
            </text>
        );

        return <g className="axis-labels">{labels}</g>;
    };

    const renderConstruction = () => {
        if (!constructionStep) return null;
        const { type, step } = constructionStep;

        const drawConstructionArc = (center, radius, color = "#94a3b8") => (
            <circle cx={center.x} cy={center.y} r={radius} fill="none" stroke={color} strokeWidth="1" strokeDasharray="4,4" opacity="0.6" />
        );

        if (type === 'circumcenter') {
            // Sequence: AB (0-5) -> BC (6-11) -> AC (12-17) -> Show Center

            const drawBisectorStep = (p1, p2, mid, currentStep, startStep, label) => {
                const localStep = currentStep - startStep;
                if (localStep < 0) return null; // Not started yet

                // Keep showing result if we are past this phase
                if (localStep > 5) {
                    return (
                        <g key={label}>
                            {drawPerpBisector(mid, p1, p2)}
                            <circle cx={mid.x} cy={mid.y} r="5" fill="#10b981" />
                            <text x={mid.x + 10} y={mid.y - 10} fill="#10b981" fontWeight="bold" fontSize="12">{label}</text>
                        </g>
                    );
                }

                const d = Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);
                const r = d * 0.7;

                return (
                    <g key={label}>
                        {localStep >= 0 && <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#10b981" strokeWidth="4" opacity="0.3" />}
                        {localStep >= 1 && drawConstructionArc(p1, r, "#f59e0b")}
                        {localStep >= 2 && drawConstructionArc(p2, r, "#f59e0b")}
                        {localStep >= 3 && drawPerpBisector(mid, p1, p2)}
                        {localStep >= 4 && <circle cx={mid.x} cy={mid.y} r="6" fill="#10b981" />}
                        {localStep >= 5 && <text x={mid.x + 10} y={mid.y - 10} fill="#10b981" fontWeight="bold">{label}</text>}
                    </g>
                );
            };

            return (
                <g className="construction-layer pointer-events-none">
                    <text x="50" y="50" className="text-sm font-bold fill-slate-500">
                        作圖演示: 外心 (步驟 {step + 1}/19)
                    </text>
                    {drawBisectorStep(A, B, midAB, step, 0, "L1")}
                    {drawBisectorStep(B, C, midBC, step, 6, "L2")}
                    {drawBisectorStep(A, C, midAC, step, 12, "L3")}

                    {step >= 18 && circum && circum.center && (
                        <g className="animate-pulse">
                            <circle cx={circum.center.x} cy={circum.center.y} r="8" fill="#10b981" stroke="white" strokeWidth="2" />
                            <text x={circum.center.x + 15} y={circum.center.y} fill="#10b981" fontWeight="bold" fontSize="16">O (外心)</text>
                        </g>
                    )}
                </g>
            );
        } else if (type === 'centroid') {
            // Sequence: BC (0-1) -> AC (2-3) -> AB (4-5) -> Show Center
            const drawMedianStep = (v, mid, currentStep, startStep, label) => {
                const localStep = currentStep - startStep;
                if (localStep < 0) return null;

                if (localStep > 1) {
                    return (
                        <g key={label}>
                            <line x1={v.x} y1={v.y} x2={mid.x} y2={mid.y} stroke="#f97316" strokeWidth="1" opacity="0.8" strokeDasharray="5,5" />
                            <circle cx={mid.x} cy={mid.y} r="4" fill="#f97316" opacity="0.5" />
                        </g>
                    );
                }

                return (
                    <g key={label}>
                        {localStep >= 0 && (
                            // Highlight Midpoint
                            <g>
                                <circle cx={mid.x} cy={mid.y} r="6" fill="#f97316" />
                                <text x={mid.x + 10} y={mid.y + 15} fill="#f97316" fontSize="12">Mid</text>
                            </g>
                        )}
                        {localStep >= 1 && (
                            // Draw Line
                            <line x1={v.x} y1={v.y} x2={mid.x} y2={mid.y} stroke="#f97316" strokeWidth="2" />
                        )}
                    </g>
                );
            };

            return (
                <g className="construction-layer pointer-events-none">
                    <text x="50" y="50" className="text-sm font-bold fill-slate-500">
                        作圖演示: 重心 (步驟 {step + 1}/7)
                    </text>
                    {drawMedianStep(A, midBC, step, 0, "Ma")}
                    {drawMedianStep(B, midAC, step, 2, "Mb")}
                    {drawMedianStep(C, midAB, step, 4, "Mc")}

                    {step >= 6 && centroid && (
                        <g className="animate-pulse">
                            <circle cx={centroid.x} cy={centroid.y} r="8" fill="#f97316" stroke="white" strokeWidth="2" />
                            <text x={centroid.x + 15} y={centroid.y} fill="#f97316" fontWeight="bold" fontSize="16">G (重心)</text>
                        </g>
                    )}
                </g>
            );

        } else if (type === 'incenter') {
            // Sequence: Angle A (0-2) -> Angle B (3-5) -> Angle C (6-8) -> Show Center
            const drawAngleBisectorStep = (v, p1, p2, bisectPt, currentStep, startStep) => {
                const localStep = currentStep - startStep;
                if (localStep < 0) return null;

                // Calculate intersection points on sides for realistic construction
                const R = 45; // Radius for first arc on vertex

                const dx1 = p1.x - v.x;
                const dy1 = p1.y - v.y;
                const len1 = Math.sqrt(dx1 * dx1 + dy1 * dy1);
                const k1 = { x: v.x + (dx1 / len1) * R, y: v.y + (dy1 / len1) * R };

                const dx2 = p2.x - v.x;
                const dy2 = p2.y - v.y;
                const len2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);
                const k2 = { x: v.x + (dx2 / len2) * R, y: v.y + (dy2 / len2) * R };

                if (localStep > 2) {
                    return (
                        <line x1={v.x} y1={v.y} x2={bisectPt.x} y2={bisectPt.y} stroke="#3b82f6" strokeWidth="1" strokeDasharray="5,5" opacity="0.6" />
                    );
                }

                return (
                    <g>
                        {/* Step 1: Arc at Vertex and mark intersections */}
                        {localStep >= 0 && (
                            <g>
                                {drawConstructionArc(v, R, "#f59e0b")}
                                <circle cx={k1.x} cy={k1.y} r="3" fill="#f59e0b" opacity="0.8" />
                                <circle cx={k2.x} cy={k2.y} r="3" fill="#f59e0b" opacity="0.8" />
                            </g>
                        )}
                        {/* Step 2: Arcs from intersections K1 and K2 */}
                        {localStep >= 1 && (
                            <g>
                                {drawConstructionArc(k1, R, "#6366f1")}
                                {drawConstructionArc(k2, R, "#6366f1")}
                                {/* Visualizing the intersection point of these two arcs roughly */}
                                <circle cx={bisectPt.x} cy={bisectPt.y} r="2" fill="#6366f1" opacity="0.4" />
                            </g>
                        )}
                        {/* Step 3: Draw Bisector Line */}
                        {localStep >= 2 && <line x1={v.x} y1={v.y} x2={bisectPt.x} y2={bisectPt.y} stroke="#3b82f6" strokeWidth="2" />}
                    </g>
                );
            };

            return (
                <g className="construction-layer pointer-events-none">
                    <text x="50" y="50" className="text-sm font-bold fill-slate-500">
                        作圖演示: 內心 (步驟 {step + 1}/10)
                    </text>
                    {drawAngleBisectorStep(A, C, B, bisectA, step, 0)}
                    {drawAngleBisectorStep(B, A, C, bisectB, step, 3)}
                    {drawAngleBisectorStep(C, B, A, bisectC, step, 6)}

                    {step >= 9 && incenter && incenter.center && (
                        <g className="animate-pulse">
                            <circle cx={incenter.center.x} cy={incenter.center.y} r="8" fill="#3b82f6" stroke="white" strokeWidth="2" />
                            <text x={incenter.center.x + 15} y={incenter.center.y} fill="#3b82f6" fontWeight="bold" fontSize="16">I (內心)</text>
                        </g>
                    )}
                </g>
            );

        } else if (type === 'orthocenter') {
            // Sequence: Alt A (0-2) -> Alt B (3-5) -> Alt C (6-8) -> Show Center
            const drawAltitudeStep = (v, p1, p2, altPt, currentStep, startStep) => {
                const localStep = currentStep - startStep;
                if (localStep < 0) return null;

                // Calculate geometry for construction
                // 1. Vector along the base P1-P2
                const dx = p2.x - p1.x;
                const dy = p2.y - p1.y;
                const len = Math.sqrt(dx * dx + dy * dy);
                const ux = dx / len;
                const uy = dy / len;

                // 2. Define two cut points K1, K2 equidistant from the altitude foot (altPt)
                const spread = 40;
                const k1 = { x: altPt.x + ux * spread, y: altPt.y + uy * spread };
                const k2 = { x: altPt.x - ux * spread, y: altPt.y - uy * spread };

                // 3. Radius for the main arc from Vertex V
                const radiusV = Math.sqrt((k1.x - v.x) ** 2 + (k1.y - v.y) ** 2);

                // 4. Verification point X (intersection of arcs from K1, K2)
                // This would naturally be the reflection of V across the line, or just further down the altitude.
                // We'll draw arcs with radius slightly larger than spread to ensure good visual intersection
                const arcRadius = 50;

                // Vector from F to V
                const vx = v.x - altPt.x;
                const vy = v.y - altPt.y;
                const distV = Math.sqrt(vx * vx + vy * vy);
                // Direction F->V reversed is F->Opposite
                const nx = -vx / distV;
                const ny = -vy / distV;
                // Intersection point approx location for visual target
                const crossPt = {
                    x: altPt.x + nx * Math.sqrt(arcRadius ** 2 - spread ** 2),
                    y: altPt.y + ny * Math.sqrt(arcRadius ** 2 - spread ** 2)
                };

                if (localStep > 2) {
                    return (
                        <line x1={v.x} y1={v.y} x2={altPt.x} y2={altPt.y} stroke="#a855f7" strokeWidth="1" strokeDasharray="5,5" opacity="0.6" />
                    );
                }

                return (
                    <g>
                        {localStep >= 0 && (
                            <g>
                                {/* Extend the base line to visually show we handle obtuse triangles */}
                                <line x1={p1.x - dx} y1={p1.y - dy} x2={p2.x + dx} y2={p2.y + dy} stroke="#94a3b8" strokeWidth="1" strokeDasharray="2,2" opacity="0.3" />
                                {/* Main Arc from Vertex cutting the line at K1, K2 */}
                                {drawConstructionArc(v, radiusV, "#f59e0b")}
                                <circle cx={k1.x} cy={k1.y} r="3" fill="#f59e0b" opacity="0.8" />
                                <circle cx={k2.x} cy={k2.y} r="3" fill="#f59e0b" opacity="0.8" />
                            </g>
                        )}
                        {localStep >= 1 && (
                            <g>
                                {/* Two Arcs from K1 and K2 intersecting below */}
                                {drawConstructionArc(k1, arcRadius, "#a855f7")}
                                {drawConstructionArc(k2, arcRadius, "#a855f7")}
                                {/* Highlight intersection */}
                                {/* Note: The intersection might not be exactly visible if radius is small, but showing the arcs is the key */}
                            </g>
                        )}
                        {localStep >= 2 && (
                            // Draw lines connecting to show the perpendicularity
                            <line x1={v.x} y1={v.y} x2={altPt.x} y2={altPt.y} stroke="#a855f7" strokeWidth="2" />
                        )}
                    </g>
                )
            };

            return (
                <g className="construction-layer pointer-events-none">
                    <text x="50" y="50" className="text-sm font-bold fill-slate-500">
                        作圖演示: 垂心 (步驟 {step + 1}/10)
                    </text>
                    {drawAltitudeStep(A, B, C, altA, step, 0)}
                    {drawAltitudeStep(B, A, C, altB, step, 3)}
                    {drawAltitudeStep(C, A, B, altC, step, 6)}

                    {step >= 9 && orthocenter && (
                        <g className="animate-pulse">
                            <circle cx={orthocenter.x} cy={orthocenter.y} r="8" fill="#a855f7" stroke="white" strokeWidth="2" />
                            <text x={orthocenter.x + 15} y={orthocenter.y} fill="#a855f7" fontWeight="bold" fontSize="16">H (垂心)</text>
                        </g>
                    )}
                </g>
            );
        }

        return null;
    };

    return (
        <div className="relative w-full h-full bg-white rounded-xl shadow-inner overflow-hidden touch-none">
            <svg
                ref={svgRef}
                viewBox="0 0 800 600"
                className={`w-full h-full ${dragging === 'bg' ? 'cursor-grabbing' : 'cursor-crosshair'}`}
                onMouseDown={handleBgMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={handleBgTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleMouseUp}
                onWheel={handleWheel}
            >
                <defs>
                    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="1" dy="1" stdDeviation="2" floodOpacity="0.3" />
                    </filter>
                    <pattern id="gridSmall" width="10" height="10" patternUnits="userSpaceOnUse">
                        <path d="M 10 0 L 0 0 0 10" fill="none" stroke="#e2e8f0" strokeWidth="0.5" />
                    </pattern>
                    <pattern id="gridLarge" width="50" height="50" patternUnits="userSpaceOnUse">
                        <rect width="50" height="50" fill="url(#gridSmall)" />
                        <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#cbd5e1" strokeWidth="1" />
                    </pattern>
                </defs>

                <g
                    ref={groupRef}
                    transform={`translate(${SVG_WIDTH / 2 + pan.x}, ${SVG_HEIGHT / 2 + pan.y}) scale(${scale}) translate(-${SVG_WIDTH / 2}, -${SVG_HEIGHT / 2})`}
                >
                    {/* Grid Layer */}
                    {showGrid && (
                        <rect
                            x={-5000}
                            y={-5000}
                            width={10000}
                            height={10000}
                            fill="url(#gridLarge)"
                            opacity="0.8"
                        />
                    )}

                    {/* Axes lines (optional but helpful with grid) */}
                    {showGrid && (
                        <>
                            <line x1={SVG_WIDTH / 2} y1={-5000} x2={SVG_WIDTH / 2} y2={5000} stroke="#94a3b8" strokeWidth="2" />
                            <line x1={-5000} y1={SVG_HEIGHT / 2} x2={5000} y2={SVG_HEIGHT / 2} stroke="#94a3b8" strokeWidth="2" />
                            {renderAxisLabels()}
                        </>
                    )}
                    {renderConstruction()}
                    {activeCenters.centroid && (
                        <g className="text-orange-500">
                            <line x1={A.x} y1={A.y} x2={midBC.x} y2={midBC.y} stroke="currentColor" strokeWidth="1.5" strokeDasharray="4,4" />
                            <line x1={B.x} y1={B.y} x2={midAC.x} y2={midAC.y} stroke="currentColor" strokeWidth="1.5" strokeDasharray="4,4" />
                            <line x1={C.x} y1={C.y} x2={midAB.x} y2={midAB.y} stroke="currentColor" strokeWidth="1.5" strokeDasharray="4,4" />
                            <circle cx={centroid.x} cy={centroid.y} r="5" fill="currentColor" />
                            <text x={centroid.x + 10} y={centroid.y - 10} fill="currentColor" fontWeight="bold">G (重心)</text>
                        </g>
                    )}

                    {activeCenters.circumcenter && circum && circum.center && constructionStep?.type !== 'circumcenter' && (
                        <g className="text-emerald-500">
                            {drawPerpBisector(midAB, A, B)}
                            {drawPerpBisector(midBC, B, C)}
                            {drawPerpBisector(midAC, A, C)}
                            <circle cx={circum.center.x} cy={circum.center.y} r={circum.radius} fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3,3" opacity="0.5" />
                            <circle cx={circum.center.x} cy={circum.center.y} r="5" fill="currentColor" />
                            <text x={circum.center.x + 10} y={circum.center.y - 10} fill="currentColor" fontWeight="bold">O (外心)</text>
                        </g>
                    )}

                    {activeCenters.incenter && incenter && incenter.center && (
                        <g className="text-blue-500">
                            <line x1={A.x} y1={A.y} x2={bisectA.x} y2={bisectA.y} stroke="currentColor" strokeWidth="1.5" strokeDasharray="4,4" />
                            <line x1={B.x} y1={B.y} x2={bisectB.x} y2={bisectB.y} stroke="currentColor" strokeWidth="1.5" strokeDasharray="4,4" />
                            <line x1={C.x} y1={C.y} x2={bisectC.x} y2={bisectC.y} stroke="currentColor" strokeWidth="1.5" strokeDasharray="4,4" />
                            <circle cx={incenter.center.x} cy={incenter.center.y} r={incenter.radius} fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="3,3" opacity="0.5" />
                            <circle cx={incenter.center.x} cy={incenter.center.y} r="5" fill="currentColor" />
                            <text x={incenter.center.x + 10} y={incenter.center.y - 10} fill="currentColor" fontWeight="bold">I (內心)</text>
                        </g>
                    )}

                    {activeCenters.orthocenter && orthocenter && (
                        <g className="text-purple-500">
                            <line x1={A.x} y1={A.y} x2={altA.x} y2={altA.y} stroke="currentColor" strokeWidth="1.5" strokeDasharray="4,4" />
                            <line x1={B.x} y1={B.y} x2={altB.x} y2={altB.y} stroke="currentColor" strokeWidth="1.5" strokeDasharray="4,4" />
                            <line x1={C.x} y1={C.y} x2={altC.x} y2={altC.y} stroke="currentColor" strokeWidth="1.5" strokeDasharray="4,4" />
                            <line x1={A.x} y1={A.y} x2={orthocenter.x} y2={orthocenter.y} stroke="currentColor" strokeWidth="0.5" strokeDasharray="2,2" opacity="0.5" />
                            <line x1={B.x} y1={B.y} x2={orthocenter.x} y2={orthocenter.y} stroke="currentColor" strokeWidth="0.5" strokeDasharray="2,2" opacity="0.5" />
                            <line x1={C.x} y1={C.y} x2={orthocenter.x} y2={orthocenter.y} stroke="currentColor" strokeWidth="0.5" strokeDasharray="2,2" opacity="0.5" />
                            <circle cx={orthocenter.x} cy={orthocenter.y} r="5" fill="currentColor" />
                            <text x={orthocenter.x + 10} y={orthocenter.y - 10} fill="currentColor" fontWeight="bold">H (垂心)</text>
                        </g>
                    )}

                    {/* Quiz Mode Visualization */}
                    {quizState?.active && quizState?.showResult && quizState?.guessedPoint && (() => {
                        let targetPoint = null;
                        if (quizState.target === 'centroid') targetPoint = centroid;
                        else if (quizState.target === 'circumcenter') targetPoint = circum?.center;
                        else if (quizState.target === 'incenter') targetPoint = incenter?.center;
                        else if (quizState.target === 'orthocenter') targetPoint = orthocenter;

                        if (!targetPoint) return null;

                        const gp = quizState.guessedPoint;
                        const dist = Math.sqrt((gp.x - targetPoint.x) ** 2 + (gp.y - targetPoint.y) ** 2);

                        let scoreMsg = "";
                        let scoreColor = "";
                        if (dist < 15) { scoreMsg = "神準! (Perfect!)"; scoreColor = "#10b981"; }
                        else if (dist < 50) { scoreMsg = "很接近了! (Great!)"; scoreColor = "#f59e0b"; }
                        else { scoreMsg = "再加油 (Try again)"; scoreColor = "#ef4444"; }

                        return (
                            <g className="quiz-result animate-in fade-in zoom-in duration-300">
                                <line x1={gp.x} y1={gp.y} x2={targetPoint.x} y2={targetPoint.y} stroke="#64748b" strokeWidth="2" strokeDasharray="5,5" />
                                <g transform={`translate(${gp.x}, ${gp.y})`}>
                                    <line x1="-8" y1="-8" x2="8" y2="8" stroke="#ef4444" strokeWidth="3" />
                                    <line x1="8" y1="-8" x2="-8" y2="8" stroke="#ef4444" strokeWidth="3" />
                                    <text y="-15" textAnchor="middle" fill="#ef4444" fontWeight="bold">Your Guess</text>
                                </g>
                                <g transform={`translate(${targetPoint.x}, ${targetPoint.y})`}>
                                    <circle r="6" fill="#10b981" stroke="white" strokeWidth="2" />
                                    <circle r="12" fill="none" stroke="#10b981" strokeWidth="2" opacity="0.5" className="animate-ping" />
                                    <text y="-25" textAnchor="middle" fill="#10b981" fontWeight="bold">Correct</text>
                                </g>
                                {/* Move score label further down to avoid overlapping the points, especially when close */}
                                <g transform={`translate(${(gp.x + targetPoint.x) / 2}, ${(gp.y + targetPoint.y) / 2 + 40})`}>
                                    <rect x="-60" y="-15" width="120" height="30" rx="15" fill="white" stroke={scoreColor} strokeWidth="1" opacity="0.9" />
                                    <text y="5" textAnchor="middle" fill={scoreColor} fontWeight="bold" fontSize="14">{scoreMsg}</text>
                                </g>
                            </g>
                        );
                    })()}

                    {/* Euler Line */}
                    {showEulerLine && centroid && circum && circum.center && orthocenter && (
                        <g className="text-red-500">
                            {/* Draw line extending through O and H. 
                                 O (Circumcenter), G (Centroid), H (Orthocenter) are collinear.
                                 We draw a line segment connecting them and extending a bit.
                             */}
                            <line
                                x1={circum.center.x + (orthocenter.x - circum.center.x) * -0.5}
                                y1={circum.center.y + (orthocenter.y - circum.center.y) * -0.5}
                                x2={orthocenter.x + (orthocenter.x - circum.center.x) * 0.5}
                                y2={orthocenter.y + (orthocenter.y - circum.center.y) * 0.5}
                                stroke="#ef4444"
                                strokeWidth="3"
                                strokeDasharray="10,5"
                                opacity="0.8"
                            />
                            {/* Ensure points are visible even if their toggles are off */}
                            {!activeCenters.circumcenter && (
                                <circle cx={circum.center.x} cy={circum.center.y} r="4" fill="#10b981" opacity="0.7">
                                    <title>Outer Center</title>
                                </circle>
                            )}
                            {!activeCenters.centroid && (
                                <circle cx={centroid.x} cy={centroid.y} r="4" fill="#f97316" opacity="0.7">
                                    <title>Centroid</title>
                                </circle>
                            )}
                            {!activeCenters.orthocenter && (
                                <circle cx={orthocenter.x} cy={orthocenter.y} r="4" fill="#a855f7" opacity="0.7">
                                    <title>Orthocenter</title>
                                </circle>
                            )}

                            {/* Label Euler Line */}
                            <text
                                x={(circum.center.x + orthocenter.x) / 2 + 10}
                                y={(circum.center.y + orthocenter.y) / 2 - 10}
                                fill="#ef4444"
                                fontWeight="bold"
                                fontSize="14"
                            >
                                Euler Line
                            </text>
                        </g>
                    )}

                    <g>
                        {drawAngleArc(A, B, C, angleA)}
                        {drawAngleArc(B, C, A, angleB)}
                        {drawAngleArc(C, A, B, angleC)}
                    </g>

                    <polygon
                        points={`${A.x},${A.y} ${B.x},${B.y} ${C.x},${C.y}`}
                        fill="none"
                        stroke="#334155"
                        strokeWidth="3"
                        strokeLinejoin="round"
                    />

                    {vertices.map((v, i) => {
                        const labelOffsets = [
                            { x: 0, y: -20 },
                            { x: -25, y: 5 },
                            { x: 15, y: 5 }
                        ];
                        const offset = labelOffsets[i];

                        return (
                            <g
                                key={i}
                                onMouseDown={handleMouseDown(i)}
                                onDoubleClick={handleVertexClick(i)}
                                onTouchStart={handleTouchStart(i)}
                                className="cursor-move"
                                style={{ touchAction: 'none' }}
                            >
                                <circle cx={v.x} cy={v.y} r="15" fill="transparent" />
                                <circle cx={v.x} cy={v.y} r="6" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
                                <text
                                    x={v.x + offset.x}
                                    y={v.y + offset.y}
                                    className="select-none"
                                    fill="#0f172a"
                                    fontSize="20"
                                    fontWeight="bold"
                                    textAnchor="middle"
                                    dominantBaseline="middle"
                                >
                                    {String.fromCharCode(65 + i)}
                                </text>
                            </g>
                        );
                    })}
                </g>
            </svg>

            {editingVertex !== null && (
                <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-30 z-50">
                    <div className="bg-white rounded-lg shadow-xl p-6 w-80" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-lg font-bold text-slate-800 mb-4">
                            編輯頂點 {String.fromCharCode(65 + editingVertex)} 座標
                        </h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">X 座標</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    value={tempCoords.x}
                                    onChange={(e) => setTempCoords({ ...tempCoords, x: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    autoFocus
                                    onKeyDown={(e) => e.key === 'Enter' && handleCoordSubmit()}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Y 座標</label>
                                <input
                                    type="number"
                                    step="0.1"
                                    value={tempCoords.y}
                                    onChange={(e) => setTempCoords({ ...tempCoords, y: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    onKeyDown={(e) => e.key === 'Enter' && handleCoordSubmit()}
                                />
                            </div>
                        </div>
                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={handleCoordCancel}
                                className="flex-1 px-4 py-2 bg-slate-200 text-slate-700 rounded-md hover:bg-slate-300 transition-colors"
                            >
                                取消
                            </button>
                            <button
                                onClick={handleCoordSubmit}
                                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
                            >
                                確定
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GeometryBoard;
