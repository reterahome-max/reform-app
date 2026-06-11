import type {
  FloorPlan, MeasurementRoom, MeasurementRoomCategory,
  WallMeasurement, Direction,
} from "@/types";

const DIRECTIONS: Direction[] = ["north", "east", "south", "west"];

export function defaultWall(direction: Direction): WallMeasurement {
  return {
    direction, width: 0, height: 0,
    openings: [], deductionMethod: "individual",
    lossRate: 10, photoUrl: "", completed: false,
  };
}

export function defaultWalls(): WallMeasurement[] {
  return DIRECTIONS.map(defaultWall);
}

type RoomTemplate = { name: string; category: MeasurementRoomCategory };

const COMMON_ROOMS: RoomTemplate[] = [
  { name: "浴室", category: "bathroom" },
  { name: "トイレ", category: "toilet" },
  { name: "洗面所", category: "washroom" },
  { name: "玄関", category: "entrance" },
];

const FLOOR_PLAN_TEMPLATES: Record<FloorPlan, RoomTemplate[]> = {
  "1R":  [{ name: "ワンルーム", category: "one_room" }, ...COMMON_ROOMS],
  "1K":  [{ name: "洋室", category: "bedroom" }, { name: "キッチン", category: "K" }, ...COMMON_ROOMS],
  "1DK": [{ name: "洋室", category: "bedroom" }, { name: "ダイニングキッチン", category: "DK" }, ...COMMON_ROOMS],
  "1LDK":[{ name: "洋室", category: "bedroom" }, { name: "LDK", category: "LDK" }, ...COMMON_ROOMS],
  "2K":  [{ name: "洋室1", category: "bedroom" }, { name: "洋室2", category: "bedroom" }, { name: "キッチン", category: "K" }, ...COMMON_ROOMS],
  "2DK": [{ name: "洋室1", category: "bedroom" }, { name: "洋室2", category: "bedroom" }, { name: "ダイニングキッチン", category: "DK" }, ...COMMON_ROOMS],
  "2LDK":[{ name: "洋室1", category: "bedroom" }, { name: "洋室2", category: "bedroom" }, { name: "LDK", category: "LDK" }, ...COMMON_ROOMS],
  "3K":  [{ name: "洋室1", category: "bedroom" }, { name: "洋室2", category: "bedroom" }, { name: "洋室3", category: "bedroom" }, { name: "キッチン", category: "K" }, ...COMMON_ROOMS],
  "3DK": [{ name: "洋室1", category: "bedroom" }, { name: "洋室2", category: "bedroom" }, { name: "洋室3", category: "bedroom" }, { name: "ダイニングキッチン", category: "DK" }, ...COMMON_ROOMS],
  "3LDK":[{ name: "洋室1", category: "bedroom" }, { name: "洋室2", category: "bedroom" }, { name: "洋室3", category: "bedroom" }, { name: "LDK", category: "LDK" }, ...COMMON_ROOMS],
  "4LDK以上":[
    { name: "洋室1", category: "bedroom" }, { name: "洋室2", category: "bedroom" },
    { name: "洋室3", category: "bedroom" }, { name: "洋室4", category: "bedroom" },
    { name: "LDK", category: "LDK" }, { name: "廊下", category: "corridor" }, ...COMMON_ROOMS,
  ],
};

export function generateRoomsFromFloorPlan(
  propertyId: string,
  floorPlan: FloorPlan
): Omit<MeasurementRoom, "id" | "createdAt" | "updatedAt">[] {
  const templates = FLOOR_PLAN_TEMPLATES[floorPlan] ?? FLOOR_PLAN_TEMPLATES["1LDK"];
  return templates.map((t, i) => ({
    propertyId,
    name: t.name,
    category: t.category,
    order: i,
    status: "not_measured" as const,
    walls: defaultWalls(),
    notes: "",
  }));
}

export function calcWallGrossArea(w: WallMeasurement): number {
  return w.width * w.height;
}

export function calcWallNetArea(w: WallMeasurement): number {
  const gross = calcWallGrossArea(w);
  if (w.deductionMethod === "individual") {
    const openingsArea = w.openings.reduce((s, o) => s + o.width * o.height, 0);
    return Math.max(0, gross - openingsArea);
  }
  return gross * (1 - w.lossRate / 100);
}

export function calcRoomNetArea(room: MeasurementRoom): number {
  return room.walls.reduce((s, w) => s + calcWallNetArea(w), 0);
}

export function deriveRoomStatus(room: MeasurementRoom): MeasurementRoom["status"] {
  const measured = room.walls.filter(w => w.width > 0 && w.height > 0).length;
  if (measured === 0) return "not_measured";
  if (measured === room.walls.length) return "completed";
  return "measuring";
}
