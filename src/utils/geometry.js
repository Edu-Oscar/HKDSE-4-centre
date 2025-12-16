// Geometry Utility Functions

export const distance = (p1, p2) => {
    return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
};

export const midpoint = (p1, p2) => {
    return { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
};

export const slope = (p1, p2) => {
    if (p2.x === p1.x) return Infinity;
    return (p2.y - p1.y) / (p2.x - p1.x);
};

// Line equation: y = mx + c
// For vertical lines, m is Infinity, and we store x = c_val
export const getLineEquation = (p1, p2) => {
    const m = slope(p1, p2);
    if (m === Infinity) {
        return { m: Infinity, c: p1.x }; // x = p1.x
    }
    const c = p1.y - m * p1.x;
    return { m, c };
};

// Get perpendicular slope
export const perpendicularSlope = (m) => {
    if (m === 0) return Infinity;
    if (m === Infinity) return 0;
    return -1 / m;
};

// Intersection of two lines
export const intersect = (line1, line2) => {
    // line: { m, c }
    // If both vertical (parallel), no intersection (or infinite) - assume not parallel for this triangle context usually
    if (line1.m === line2.m) return null;

    let x, y;

    if (line1.m === Infinity) {
        x = line1.c;
        y = line2.m * x + line2.c;
    } else if (line2.m === Infinity) {
        x = line2.c;
        y = line1.m * x + line1.c;
    } else {
        x = (line2.c - line1.c) / (line1.m - line2.m);
        y = line1.m * x + line1.c;
    }
    return { x, y };
};

// --- Centers ---

// Centroid (G): Average of coordinates
export const calculateCentroid = (A, B, C) => {
    return {
        x: (A.x + B.x + C.x) / 3,
        y: (A.y + B.y + C.y) / 3,
    };
};

// Circumcenter (O): Intersection of perpendicular bisectors
export const calculateCircumcenter = (A, B, C) => {
    const midAB = midpoint(A, B);
    const midBC = midpoint(B, C);

    const slopeAB = slope(A, B);
    const slopeBC = slope(B, C);

    const perpSlopeAB = perpendicularSlope(slopeAB);
    const perpSlopeBC = perpendicularSlope(slopeBC);

    const line1 = perpSlopeAB === Infinity
        ? { m: Infinity, c: midAB.x }
        : { m: perpSlopeAB, c: midAB.y - perpSlopeAB * midAB.x };

    const line2 = perpSlopeBC === Infinity
        ? { m: Infinity, c: midBC.x }
        : { m: perpSlopeBC, c: midBC.y - perpSlopeBC * midBC.x };

    const center = intersect(line1, line2);
    const radius = center ? distance(center, A) : 0;

    return { center, radius };
};

// Incenter (I): Intersection of angle bisectors
// Formula: (aA + bB + cC) / (a + b + c) where a, b, c are side lengths opposite to A, B, C
export const calculateIncenter = (A, B, C) => {
    const a = distance(B, C);
    const b = distance(A, C);
    const c = distance(A, B);
    const p = a + b + c;

    const x = (a * A.x + b * B.x + c * C.x) / p;
    const y = (a * A.y + b * B.y + c * C.y) / p;

    // Inradius calculation: Area / semi-perimeter
    // Area using Heron's formula
    const s = p / 2;
    const area = Math.sqrt(s * (s - a) * (s - b) * (s - c));
    const radius = area / s;

    return { center: { x, y }, radius };
};

// Orthocenter (H): Intersection of altitudes
export const calculateOrthocenter = (A, B, C) => {
    const slopeAB = slope(A, B);
    const slopeBC = slope(B, C);

    const altitudeSlopeC = perpendicularSlope(slopeAB); // Altitude from C to AB
    const altitudeSlopeA = perpendicularSlope(slopeBC); // Altitude from A to BC

    const line1 = altitudeSlopeC === Infinity
        ? { m: Infinity, c: C.x }
        : { m: altitudeSlopeC, c: C.y - altitudeSlopeC * C.x };

    const line2 = altitudeSlopeA === Infinity
        ? { m: Infinity, c: A.x }
        : { m: altitudeSlopeA, c: A.y - altitudeSlopeA * A.x };

    return intersect(line1, line2);
};

// Helper to get points for drawing lines extending to edges of the board (or just long enough)
// For this specific UI, we might just draw segments from vertex to opposite side (Median, Altitude, Angle Bisector)
// or full lines for Perpendicular Bisectors.

// Get foot of altitude from P to line segment AB
export const getAltitudeFoot = (P, A, B) => {
    const mAB = slope(A, B);
    if (mAB === Infinity) {
        return { x: A.x, y: P.y };
    }
    if (mAB === 0) {
        return { x: P.x, y: A.y };
    }

    const mAlt = -1 / mAB;
    const cAlt = P.y - mAlt * P.x;
    const cAB = A.y - mAB * A.x;

    const x = (cAlt - cAB) / (mAB - mAlt);
    const y = mAB * x + cAB;
    return { x, y };
};

// Get point on BC where angle bisector from A intersects BC
export const getAngleBisectorFoot = (A, B, C) => {
    const c = distance(A, B);
    const b = distance(A, C);
    // Ratio BD/DC = c/b
    // D = (bB + cC) / (b + c)
    const x = (b * B.x + c * C.x) / (b + c);
    const y = (b * B.y + c * C.y) / (b + c);
    return { x, y };
};

// Calculate the three interior angles of the triangle in degrees
// Using the law of cosines: cos(C) = (a² + b² - c²) / (2ab)
export const calculateAngles = (A, B, C) => {
    // Side lengths
    const a = distance(B, C); // opposite to A
    const b = distance(A, C); // opposite to B
    const c = distance(A, B); // opposite to C

    // Angle at A (between sides b and c)
    const cosA = (b * b + c * c - a * a) / (2 * b * c);
    const angleA = Math.acos(Math.max(-1, Math.min(1, cosA))) * (180 / Math.PI);

    // Angle at B (between sides a and c)
    const cosB = (a * a + c * c - b * b) / (2 * a * c);
    const angleB = Math.acos(Math.max(-1, Math.min(1, cosB))) * (180 / Math.PI);

    // Angle at C (between sides a and b)
    const cosC = (a * a + b * b - c * c) / (2 * a * b);
    const angleC = Math.acos(Math.max(-1, Math.min(1, cosC))) * (180 / Math.PI);

    return { angleA, angleB, angleC };
};

