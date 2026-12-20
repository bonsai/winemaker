import physicsData from './physics.json'

/** 相対速度の基準（水 = 1.0倍） */
export const SPEED_REFERENCE = physicsData.relative_speed.reference

export interface PhysicsParams {
  /** 比重 (g/cm3)。水 = 1.0 が基準 */
  specific_gravity: number
  /** 相対速度 (x)。水 = 1.0 が基準 */
  relative_speed: number
}

export const PHYSICS: Record<string, PhysicsParams> = physicsData.elements

export function getPhysics(type: string): PhysicsParams {
  return PHYSICS[type] ?? { specific_gravity: 1.0, relative_speed: 1.0 }
}
