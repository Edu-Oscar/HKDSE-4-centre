import React, { useState } from 'react';
import GeometryBoard from './components/GeometryBoard';
import ControlPanel from './components/ControlPanel';
import InfoPanel from './components/InfoPanel';
import { Triangle } from 'lucide-react';
import { useThrottle } from './hooks/useThrottle';

function App() {
  // Triangle presets
  const getEquilateralTriangle = () => {
    const centerX = 400;
    const centerY = 300;
    const sideLength = 300;
    const height = sideLength * Math.sqrt(3) / 2;

    return [
      { x: centerX, y: centerY - (2 * height / 3) }, // Top (A)
      { x: centerX - sideLength / 2, y: centerY + (height / 3) }, // Bottom Left (B)
      { x: centerX + sideLength / 2, y: centerY + (height / 3) }, // Bottom Right (C)
    ];
  };

  const getIsoscelesTriangle = () => [
    { x: 400, y: 150 }, // Top (A)
    { x: 250, y: 450 }, // Bottom Left (B)
    { x: 550, y: 450 }, // Bottom Right (C)
  ];

  const getRightTriangle = () => [
    { x: 250, y: 150 }, // Top (A)
    { x: 250, y: 450 }, // Bottom Left (B) - right angle here
    { x: 550, y: 450 }, // Bottom Right (C)
  ];

  const [vertices, setVertices] = useState(getEquilateralTriangle());
  // Throttle info panel updates to 60fps (~16ms) or slower (e.g. 50ms) to reduce rendering load
  const throttledVertices = useThrottle(vertices, 50);

  const [activeCenters, setActiveCenters] = useState({
    centroid: false,
    circumcenter: false,
    incenter: false,
    orthocenter: false,
  });

  const [showEulerLine, setShowEulerLine] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [showAxisLabels, setShowAxisLabels] = useState(true);
  const [constructionStep, setConstructionStep] = useState(null); // { type: 'circumcenter', step: 0 } or null

  // Quiz Mode State
  const [quizState, setQuizState] = useState({
    active: false,
    target: null, // 'centroid', 'circumcenter', 'incenter', 'orthocenter'
    guessedPoint: null,
    showResult: false
  });

  const generateRandomTriangle = () => {
    const minX = 150, maxX = 650;
    const minY = 100, maxY = 500;

    // Helper for random integer in range
    const r = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

    // Generate 3 random points
    return [
      { x: r(minX, maxX), y: r(minY, maxY) },
      { x: r(minX, maxX), y: r(minY, maxY) },
      { x: r(minX, maxX), y: r(minY, maxY) }
    ];
  };

  const startQuiz = (targetCenter) => {
    // Reset other visualizations for fair play
    handleReset();
    // Override the default equilateral triangle with a random one
    setVertices(generateRandomTriangle());

    setQuizState({
      active: true,
      target: targetCenter,
      guessedPoint: null,
      showResult: false
    });
  };

  const submitGuess = (point) => {
    setQuizState(prev => ({
      ...prev,
      guessedPoint: point,
      showResult: true
    }));
  };

  const exitQuiz = () => {
    setQuizState({
      active: false,
      target: null,
      guessedPoint: null,
      showResult: false
    });
    // Restore some defaults if needed
    setShowAxisLabels(true);
  };

  const toggleGrid = () => setShowGrid(prev => !prev);
  const toggleAxisLabels = () => setShowAxisLabels(prev => !prev);

  const toggleCenter = (id) => {
    if (quizState.active) return; // Prevent toggling answers during quiz
    setActiveCenters(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleReset = () => {
    setVertices(getEquilateralTriangle());
    setActiveCenters({
      centroid: false,
      circumcenter: false,
      incenter: false,
      orthocenter: false,
    });
    setShowEulerLine(false);
    setShowGrid(false);
  };

  const setTriangleType = (type) => {
    switch (type) {
      case 'equilateral':
        setVertices(getEquilateralTriangle());
        break;
      case 'isosceles':
        setVertices(getIsoscelesTriangle());
        break;
      case 'right':
        setVertices(getRightTriangle());
        break;
      default:
        break;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-lg text-white">
            <Triangle size={24} fill="currentColor" />
          </div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-600">
            三角形的四心 (Four Centers of a Triangle)
          </h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-[calc(100vh-8rem)] min-h-[600px]">

          {/* Left: Interactive Board */}
          <div className="lg:col-span-2 h-full flex flex-col">
            <div className="flex-1 min-h-0">
              <GeometryBoard
                vertices={vertices}
                setVertices={setVertices}
                activeCenters={activeCenters}
                showEulerLine={showEulerLine}
                showGrid={showGrid}
                showAxisLabels={showAxisLabels}
                constructionStep={constructionStep}
                quizState={quizState}
                onSubmitGuess={submitGuess}
              />
            </div>
            <p className="mt-2 text-center text-sm text-slate-400">
              {quizState.active ? "點擊畫布猜測中心位置 (Click to guess)" : "拖曳頂點 (A, B, C) 以改變三角形形狀"}
            </p>
          </div>

          {/* Right: Controls & Info */}
          <div className="lg:col-span-1 overflow-y-auto pr-1">
            <ControlPanel
              activeCenters={activeCenters}
              toggleCenter={toggleCenter}
              showEulerLine={showEulerLine}
              toggleEulerLine={() => !quizState.active && setShowEulerLine(!showEulerLine)}
              showGrid={showGrid}
              toggleGrid={toggleGrid}
              showAxisLabels={showAxisLabels}
              toggleAxisLabels={toggleAxisLabels}
              onReset={handleReset}
              setTriangleType={setTriangleType}
              disabled={quizState.active}
            />
            <InfoPanel
              vertices={throttledVertices}
              activeCenters={activeCenters}
              showEulerLine={showEulerLine}
              setConstructionStep={setConstructionStep}
              constructionStep={constructionStep}
              quizState={quizState}
              onStartQuiz={startQuiz}
              onExitQuiz={exitQuiz}
            />
          </div>

        </div>
      </main>
    </div>
  );
}

export default App;
