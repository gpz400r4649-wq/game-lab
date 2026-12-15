export const MAX_PARTS=8000;
export const MAX_PROJECT_BYTES=32000000;

// Maximum base height for parts; each building layer is 3 metres.
export const MAX_BUILD_Y=60;
export const MAX_BUILD_LEVEL=20;
export const MAX_CAR_ELEVATION=120;
export const COURSE_PART_TYPES=Object.freeze(['floor','ramp','wall','box','platform','moving','bounce','dashPad','itemBox']);

export function partHeightLimit(type,world){
 return world?.template==='car'&&(type==='town'||type==='raceGate'||COURSE_PART_TYPES.includes(type))?MAX_CAR_ELEVATION:MAX_BUILD_Y;
}
