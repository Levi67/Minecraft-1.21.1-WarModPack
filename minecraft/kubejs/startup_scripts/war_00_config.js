// priority: 1000
// War system: balance values. Startup script: changes need a game restart. Everything money-related is in spurs (Numismatics base unit).
// 1 bevel = 8, 1 sprocket = 16, 1 cog = 64, 1 crown = 512, 1 sun = 4096 spurs.

global.WarConfig = {
  // Cost to declare war, paid from the declaring nation leader's Numismatics bank account.
  declareCost: 2 * 512, // 2 crowns

  // Friendly fire between members of the same nation / allied nations.
  friendlyFire: false,
  allyFire: false,

  // Death rule: keep inventory when dying inside your own nation's claims.
  keepInventoryInOwnClaims: true,

  // War flags. Place one in enemy land during a war; if it survives `minutes`, every chunk
  // of that enemy within `radius` chunks is occupied (radius 0 = 1x1, 1 = 3x3, 2 = 5x5).
  // Occupied chunks change owner when the war ends by peace or surrender.
  // Placed in your OWN land, a flag liberates occupied chunks instead.
  // The countdown pauses while the flag's chunk isn't loaded.
  flags: {
    'kubejs:war_flag_basic': { name: 'Basic War Flag', radius: 0, minutes: 10 },
    'kubejs:war_flag_industrial': { name: 'Industrial War Flag', radius: 1, minutes: 20 },
    'kubejs:war_flag_hq': { name: 'Military HQ Flag', radius: 2, minutes: 30 }
  },
  maxActiveFlagsPerNation: 3
}
