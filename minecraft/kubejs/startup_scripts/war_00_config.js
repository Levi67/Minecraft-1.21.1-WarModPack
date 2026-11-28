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
  keepInventoryInOwnClaims: true
}
