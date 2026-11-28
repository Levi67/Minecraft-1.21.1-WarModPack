// priority: 700
// War system: PvP rules + death rules (see DESIGN.md "PvP & death")
//  - Wilderness: PvP allowed.
//  - Inside any claim: PvP only between nations that are at war with each other.
//  - Same nation / allied nations: no damage (configurable in 00_config.js).
//  - Dying inside your own nation's claims keeps your inventory; dying anywhere else drops it.

const ListTag = Java.loadClass('net.minecraft.nbt.ListTag')

EntityEvents.beforeHurt(event => {
  const victim = event.entity
  if (!victim.isPlayer()) return
  const attacker = event.source.getEntity() // the owner for projectiles
  if (attacker == null || !attacker.isPlayer() || attacker.getUUID().equals(victim.getUUID())) return

  const W = global.War
  const C = global.WarConfig
  const vt = W.teamOf(victim.getUUID())
  const at = W.teamOf(attacker.getUUID())

  if (vt != null && at != null) {
    if (!C.friendlyFire && W.id(vt) === W.id(at)) { event.cancel(); return }
    if (!C.allyFire && W.isAllied(vt, at)) { event.cancel(); return }
  }

  const claim = W.claimAt(victim)
  if (claim.claimed && !W.atWar(victim.getServer(), vt, at)) {
    event.cancel()
  }
})

EntityEvents.death(event => {
  const player = event.entity
  if (!player.isPlayer() || !global.WarConfig.keepInventoryInOwnClaims) return
  const W = global.War
  const team = W.teamOf(player.getUUID())
  const claim = W.claimAt(player)
  if (team == null || claim.team == null || W.id(team) !== W.id(claim.team)) return

  const list = new ListTag()
  player.getInventory().save(list)
  player.getServer().persistentData.put('war_keepinv_' + player.getUUID(), list)
  player.getInventory().clearContent()
})

PlayerEvents.cloned(event => {
  if (event.keepData) return // not a death (e.g. returning from the End)
  const player = event.entity
  const data = player.getServer().persistentData
  const key = 'war_keepinv_' + player.getUUID()
  if (!data.contains(key)) return
  player.getInventory().load(data.getList(key, 10)) // 10 = compound tags
  data.remove(key)
  player.tell(Text.green('You died on home soil and kept your inventory.'))
})
