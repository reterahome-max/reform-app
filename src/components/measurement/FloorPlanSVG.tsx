"use client";

import { useState } from "react";
import type { MeasurementRoom, Direction, Opening } from "@/types";
import { calcWallNetArea } from "@/lib/utils/rooms";

interface Props {
  room: MeasurementRoom;
  compact?: boolean;    // compact preview mode — no buttons, no detail panel
  activeDir?: Direction; // wall currently being edited (compact mode)
}

const DIR_ORDER: Direction[] = ["north", "east", "south", "west"];
const DIR_LABEL: Record<Direction, string> = {
  north: "北面", east: "東面", south: "南面", west: "西面",
};

// Colors
const C_COMPLETE = "#3b82f6"; // blue-500
const C_ACTIVE   = "#1d4ed8"; // blue-700
const C_PENDING  = "#cbd5e1"; // slate-300

export function FloorPlanSVG({ room, compact = false, activeDir }: Props) {
  const [selectedWall, setSelectedWall] = useState<Direction | null>(null);

  // In compact mode highlight the actively-edited wall; in full mode use click selection
  const highlighted = compact ? (activeDir ?? null) : selectedWall;

  const wallMap = Object.fromEntries(
    room.walls.map((w) => [w.direction, w])
  ) as Record<Direction, typeof room.walls[0]>;

  const N = wallMap.north;
  const S = wallMap.south;
  const E = wallMap.east;
  const W = wallMap.west;

  // Room dimensions — fall back to 4 × 3 m placeholder if no data yet
  const roomW = Math.max(N?.width ?? 0, S?.width ?? 0) || 4;
  const roomD = Math.max(E?.width ?? 0, W?.width ?? 0) || 3;

  // Canvas size and padding
  const CW  = compact ? 400 : 480;
  const CH  = compact ? 200 : 380;
  const PAD = compact ? 40  : 64;

  const availW = CW - PAD * 2;
  const availH = CH - PAD * 2;
  const scale  = Math.min(availW / roomW, availH / roomD);
  const drawW  = roomW * scale;
  const drawH  = roomD * scale;
  const ox = (CW - drawW) / 2;
  const oy = (CH - drawH) / 2;

  // Wall baseline positions
  const wallLine = {
    north: { x1: ox,          y1: oy,         x2: ox + drawW, y2: oy          },
    south: { x1: ox,          y1: oy + drawH, x2: ox + drawW, y2: oy + drawH  },
    west:  { x1: ox,          y1: oy,         x2: ox,         y2: oy + drawH  },
    east:  { x1: ox + drawW,  y1: oy,         x2: ox + drawW, y2: oy + drawH  },
  };

  const isHoriz = (dir: Direction) => dir === "north" || dir === "south";
  const isWallComplete = (dir: Direction) => {
    const w = wallMap[dir];
    return w && w.width > 0 && w.height > 0;
  };

  // ── Openings ──────────────────────────────────────────────────────────────
  function renderOpenings(dir: Direction, openings: Opening[]) {
    if (!openings.length) return null;
    const { x1, y1, x2, y2 } = wallLine[dir];
    const wallLen = isHoriz(dir) ? Math.abs(x2 - x1) : Math.abs(y2 - y1);
    const totalW  = openings.reduce((s, o) => s + o.width, 0);
    const scaleO  = Math.min(1, (wallLen * 0.7) / Math.max(totalW * scale, 0.01));
    let offset    = (wallLen - openings.reduce((s, o) => s + o.width * scale * scaleO, 0)) / 2;

    return openings.map((op) => {
      const opW = op.width  * scale * scaleO;
      const H   = 6;
      let rx: number, ry: number, rw: number, rh: number;

      if (isHoriz(dir)) {
        rx = x1 + offset; ry = y1 - H / 2; rw = opW; rh = H;
      } else {
        rx = x1 - H / 2;  ry = y1 + offset; rw = H;   rh = opW;
      }
      offset += opW;
      const fill = op.type === "door" ? "#f97316" : "#06b6d4";
      return (
        <g key={op.id}>
          <rect x={rx} y={ry} width={rw} height={rh} fill="white" />
          <rect x={rx} y={ry} width={rw} height={rh} fill={fill} fillOpacity={0.85} rx={1.5} />
        </g>
      );
    });
  }

  // ── Label positions per wall ───────────────────────────────────────────────
  const fs  = compact ? 9 : 11;
  const labelPos = {
    north: { x: ox + drawW / 2, y: oy - (compact ? 10 : 18), anchor: "middle" as const },
    south: { x: ox + drawW / 2, y: oy + drawH + (compact ? 15 : 22), anchor: "middle" as const },
    east:  { x: ox + drawW + (compact ? 10 : 14), y: oy + drawH / 2, anchor: "start" as const },
    west:  { x: ox - (compact ? 10 : 14), y: oy + drawH / 2, anchor: "end" as const },
  };

  const SW = compact ? 4 : 5; // stroke width base

  return (
    <div className="select-none">
      {/* ── SVG ── */}
      <svg
        viewBox={`0 0 ${CW} ${CH}`}
        className="w-full h-auto"
        style={{ fontFamily: "'Hiragino Kaku Gothic ProN', 'Meiryo', sans-serif" }}
      >
        {/* Room fill */}
        <rect
          x={ox} y={oy} width={drawW} height={drawH}
          fill="#f8fafc" rx={2}
        />

        {/* Grid lines — full mode only */}
        {!compact && (
          <>
            <line x1={ox + drawW * 0.33} y1={oy} x2={ox + drawW * 0.33} y2={oy + drawH} stroke="#e2e8f0" strokeWidth={0.5} />
            <line x1={ox + drawW * 0.66} y1={oy} x2={ox + drawW * 0.66} y2={oy + drawH} stroke="#e2e8f0" strokeWidth={0.5} />
            <line x1={ox} y1={oy + drawH / 2} x2={ox + drawW} y2={oy + drawH / 2} stroke="#e2e8f0" strokeWidth={0.5} />
          </>
        )}

        {/* ── Walls ── */}
        {DIR_ORDER.map((dir) => {
          const { x1, y1, x2, y2 } = wallLine[dir];
          const complete  = isWallComplete(dir);
          const isActive  = dir === highlighted;
          const wall      = wallMap[dir];
          const net       = wall ? calcWallNetArea(wall) : 0;

          const color  = isActive ? C_ACTIVE : complete ? C_COMPLETE : C_PENDING;
          const sw     = isActive ? SW + 2 : SW;
          const dash   = complete ? undefined : "6 4";

          return (
            <g
              key={dir}
              onClick={compact ? undefined : () => setSelectedWall(selectedWall === dir ? null : dir)}
              style={{ cursor: compact ? "default" : "pointer" }}
            >
              {/* Wall line */}
              <line
                x1={x1} y1={y1} x2={x2} y2={y2}
                stroke={color}
                strokeWidth={sw}
                strokeDasharray={dash}
                strokeLinecap="square"
              />

              {/* Active wall: outer glow in compact mode */}
              {isActive && compact && (
                <line
                  x1={x1} y1={y1} x2={x2} y2={y2}
                  stroke={C_ACTIVE}
                  strokeWidth={sw + 6}
                  strokeLinecap="square"
                  strokeOpacity={0.12}
                />
              )}

              {/* Openings */}
              {wall && renderOpenings(dir, wall.openings ?? [])}

              {/* Direction label + net area */}
              <text
                x={labelPos[dir].x}
                y={labelPos[dir].y}
                textAnchor={labelPos[dir].anchor}
                dominantBaseline="middle"
                fontSize={fs}
                fill={isActive ? C_ACTIVE : complete ? C_COMPLETE : "#94a3b8"}
                fontWeight={isActive ? "700" : complete ? "600" : "400"}
              >
                {DIR_LABEL[dir]}{net > 0 ? ` ${net.toFixed(1)}㎡` : ""}
              </text>
            </g>
          );
        })}

        {/* ── Dimension annotations (full mode only) ── */}
        {!compact && N?.width > 0 && (
          <g>
            <line x1={ox} y1={oy - 36} x2={ox + drawW} y2={oy - 36} stroke="#94a3b8" strokeWidth={1} />
            <text x={ox + drawW / 2} y={oy - 40} textAnchor="middle" fontSize={10} fill="#94a3b8">
              {N.width.toFixed(2)}m
            </text>
          </g>
        )}
        {!compact && W?.width > 0 && (
          <g>
            <line x1={ox - 36} y1={oy} x2={ox - 36} y2={oy + drawH} stroke="#94a3b8" strokeWidth={1} />
            <text
              x={ox - 40} y={oy + drawH / 2}
              textAnchor="middle" fontSize={10} fill="#94a3b8"
              transform={`rotate(-90, ${ox - 40}, ${oy + drawH / 2})`}
            >
              {W.width.toFixed(2)}m
            </text>
          </g>
        )}

        {/* ── Room name & totals ── */}
        <text
          x={ox + drawW / 2}
          y={oy + drawH / 2 - (compact ? 5 : 8)}
          textAnchor="middle"
          fontSize={compact ? 11 : 15}
          fill="#334155"
          fontWeight="600"
        >
          {room.name}
        </text>

        {/* Ceiling height — full mode only */}
        {!compact && N?.height > 0 && (
          <text x={ox + drawW / 2} y={oy + drawH / 2 + 10} textAnchor="middle" fontSize={10} fill="#94a3b8">
            天井高 {N.height.toFixed(2)}m
          </text>
        )}

        {/* Total net area */}
        {room.walls.some((w) => calcWallNetArea(w) > 0) && (
          <text
            x={ox + drawW / 2}
            y={oy + drawH / 2 + (compact ? 8 : 24)}
            textAnchor="middle"
            fontSize={compact ? 8 : 10}
            fill="#64748b"
          >
            合計 {room.walls.reduce((s, w) => s + calcWallNetArea(w), 0).toFixed(2)}㎡
          </text>
        )}

        {/* Legend — full mode only */}
        {!compact && room.walls.some((w) => (w.openings?.length ?? 0) > 0) && (
          <g>
            <rect x={ox} y={oy + drawH + 34} width={10} height={8} fill="#f97316" fillOpacity={0.85} rx={1} />
            <text x={ox + 14} y={oy + drawH + 41} fontSize={10} fill="#64748b">ドア</text>
            <rect x={ox + 50} y={oy + drawH + 34} width={10} height={8} fill="#06b6d4" fillOpacity={0.85} rx={1} />
            <text x={ox + 64} y={oy + drawH + 41} fontSize={10} fill="#64748b">窓</text>
          </g>
        )}
      </svg>

      {/* ── Detail panel (full mode only) ── */}
      {!compact && selectedWall && wallMap[selectedWall] && (
        <div className="mx-auto mt-2 p-3 rounded-xl border border-blue-200 bg-blue-50 text-sm max-w-lg">
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-bold text-blue-700">{DIR_LABEL[selectedWall]}</span>
            <button onClick={() => setSelectedWall(null)} className="text-xs text-slate-400 hover:text-slate-600">✕</button>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs text-slate-700">
            <div>
              <span className="text-slate-400 block">横幅</span>
              {wallMap[selectedWall].width > 0 ? `${wallMap[selectedWall].width.toFixed(2)}m` : "未計測"}
            </div>
            <div>
              <span className="text-slate-400 block">高さ</span>
              {wallMap[selectedWall].height > 0 ? `${wallMap[selectedWall].height.toFixed(2)}m` : "未計測"}
            </div>
            <div>
              <span className="text-slate-400 block">実質面積</span>
              <span className="font-semibold">{calcWallNetArea(wallMap[selectedWall]).toFixed(2)}㎡</span>
            </div>
          </div>
          {(wallMap[selectedWall].openings?.length ?? 0) > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {wallMap[selectedWall].openings.map((op) => (
                <span key={op.id} className="text-xs bg-white px-2 py-0.5 rounded-full border text-slate-600">
                  {op.label} ({op.width.toFixed(1)}×{op.height.toFixed(1)}m)
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Wall selector buttons (full mode only) ── */}
      {!compact && (
        <div className="flex gap-2 justify-center mt-3 flex-wrap">
          {DIR_ORDER.map((dir) => {
            const net      = wallMap[dir] ? calcWallNetArea(wallMap[dir]) : 0;
            const isActive = selectedWall === dir;
            const complete = isWallComplete(dir);
            return (
              <button
                key={dir}
                onClick={() => setSelectedWall(isActive ? null : dir)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all"
                style={{
                  borderColor: isActive ? C_ACTIVE : "#e2e8f0",
                  background:  isActive ? "#dbeafe" : "white",
                  color:       isActive ? C_ACTIVE : complete ? C_COMPLETE : "#94a3b8",
                }}
              >
                {DIR_LABEL[dir]}
                {net > 0 && <span className="font-bold">{net.toFixed(1)}㎡</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
