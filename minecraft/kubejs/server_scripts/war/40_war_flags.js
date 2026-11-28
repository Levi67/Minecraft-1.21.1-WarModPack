// priority: 600
// War system: war flags (see DESIGN.md "Occupation")
//  - Placed in land of a nation you're at war with: if it survives its countdown, every chunk
//    of that nation within the flag's radius becomes occupied by you.
//  - Placed in your own land: if it survives, it liberates your occupied chunks within its radius.
//  - Breaking a flag (or blowing it up) cancels it.
//  - Occupied chunks change owner when the war ends by peace or surrender (War.endWar).
// Flag tiers, radius and countdown are configured in startup_scripts/war_00_config.js.

const flagSecondsLeft = flag => Math.ceil(flag.ticksLeft / 20)
const flagTimeText = flag => {
  const s = flagSecondsLeft(flag)
  return Math.floor(s / 60) + 'm ' + (s % 60) + 's'
}
const flagKey = (dim, x, y, z) => dim + '|' + x + '|' + y + '|' + z
const flagPosText = flag => flag.x + ' ' + flag.y + ' ' + flag.z

// Enemy chunks (owned by targetId) within the flag radius that would be occupied / liberated.
const flagAffectedChunks = (server, flag, tier) => {
  const W = global.War
  const occ = W.getState(server).occupations
  const cx0 = flag.x >> 4
  const cz0 = flag.z >> 4
  const out = []
  for (let dx = -tier.radius; dx <= tier.radius; dx++) {
    for (let dz = -tier.radius; dz <= tier.radius; dz++) {
      const cx = cx0 + dx
      const cz = cz0 + dz
      const key = flag.dim + '|' + cx + '|' + cz
      if (flag.mode === 'occupy') {
        const claim = W.claimAtChunk(server, flag.dim, cx, cz)
        if (claim.team != null && W.id(claim.team) === flag.target) out.push(key)
      } else {
        const o = occ[key]
        if (o != null && o.from === flag.owner && o.by === flag.target) out.push(key)
      }
    }
  }
  return out
}

const placeFlag = (itemId, event) => {
  const W = global.War
  const C = global.WarConfig
  const player = event.entity
  const block = event.block
  const tier = C.flags[itemId]
  if (tier == null) return
  if (player == null || !player.isPlayer()) { event.cancel(); return }

  const server = player.getServer()
  const dim = String(block.dimension)
  const pos = block.pos
  const mine = W.teamOf(player.getUUID())
  const claim = W.claimAtChunk(server, dim, pos.getX() >> 4, pos.getZ() >> 4)

  if (mine == null) { player.tell(Text.red('You need to be in a nation to plant war flags.')); event.cancel(); return }
  if (claim.team == null) { player.tell(Text.red('War flags must be planted inside a nation\'s claimed land.')); event.cancel(); return }

  const s = W.getState(server)
  let active = 0
  Object.keys(s.flags).forEach(k => { if (s.flags[k].owner === W.id(mine)) active++ })
  if (active >= C.maxActiveFlagsPerNation) {
    player.tell(Text.red('Your nation already has ' + active + ' active flags (max ' + C.maxActiveFlagsPerNation + ').'))
    event.cancel(); return
  }

  const flag = {
    item: itemId,
    owner: W.id(mine),
    target: null,
    mode: null,
    dim: dim,
    x: pos.getX(), y: pos.getY(), z: pos.getZ(),
    ticksLeft: tier.minutes * 60 * 20
  }

  if (W.id(claim.team) === W.id(mine)) {
    // Liberation: find an enemy occupying our land in range.
    flag.mode = 'liberate'
    const occ = s.occupations
    Object.keys(occ).forEach(k => {
      const o = occ[k]
      if (flag.target == null && o.from === flag.owner && W.atWarIds(server, o.by, o.from)) {
        const tryFlag = { mode: 'liberate', owner: flag.owner, target: o.by, dim: dim, x: flag.x, z: flag.z }
        if (flagAffectedChunks(server, tryFlag, tier).length > 0) flag.target = o.by
      }
    })
    if (flag.target == null) { player.tell(Text.red('None of your land near here is occupied.')); event.cancel(); return }
  } else {
    if (!W.atWar(server, mine, claim.team)) {
      player.tell(Text.red('You are not at war with ' + W.name(claim.team) + '.'))
      event.cancel(); return
    }
    flag.mode = 'occupy'
    flag.target = W.id(claim.team)
    if (flagAffectedChunks(server, flag, tier).length === 0) { player.tell(Text.red('No enemy land in range.')); event.cancel(); return }
  }

  s.flags[flagKey(dim, flag.x, flag.y, flag.z)] = flag
  W.save(server)

  const target = W.teamById(flag.target)
  const targetName = target ? W.name(target) : '?'
  if (flag.mode === 'occupy') {
    server.tell(Text.red('⚑ ' + W.name(mine) + ' planted a ' + tier.name + ' in ' + targetName + '\'s land at ' + flagPosText(flag) + ' (' + flagTimeText(flag) + ' until occupied)!'))
    if (target) W.tellNation(target, Text.darkRed('⚑ Destroy the enemy flag at ' + flagPosText(flag) + ' before it occupies your land!').bold())
  } else {
    server.tell(Text.yellow('⚑ ' + W.name(mine) + ' planted a ' + tier.name + ' at ' + flagPosText(flag) + ' to liberate land occupied by ' + targetName + ' (' + flagTimeText(flag) + ').'))
    if (target) W.tellNation(target, Text.red('⚑ ' + W.name(mine) + ' is trying to liberate land at ' + flagPosText(flag) + '. Destroy the flag!'))
  }
}

Object.keys(global.WarConfig.flags).forEach(id => {
  BlockEvents.placed(id, event => placeFlag(id, event))

  BlockEvents.broken(id, event => {
    const W = global.War
    const block = event.block
    const server = event.entity.getServer()
    const s = W.getState(server)
    const key = flagKey(String(block.dimension), block.pos.getX(), block.pos.getY(), block.pos.getZ())
    const flag = s.flags[key]
    if (flag == null) return
    delete s.flags[key]
    W.save(server)
    const owner = W.teamById(flag.owner)
    server.tell(Text.green('⚑ ' + (owner ? W.name(owner) : '?') + '\'s flag at ' + flagPosText(flag) + ' was torn down by ' + event.entity.getName().getString() + '.'))
  })
})

// Countdown, once per second.
ServerEvents.tick(event => {
  const server = event.server
  if (server.getTickCount() % 20 !== 0) return
  const W = global.War
  const C = global.WarConfig
  const s = W.getState(server)
  const keys = Object.keys(s.flags)
  if (keys.length === 0) return
  let changed = false

  keys.forEach(key => {
    const flag = s.flags[key]
    const tier = C.flags[flag.item]
    const owner = W.teamById(flag.owner)
    const target = W.teamById(flag.target)

    // War over or nations gone: drop the flag.
    if (tier == null || owner == null || target == null || !W.atWarIds(server, flag.owner, flag.target)) {
      W.removeFlagBlock(server, flag)
      delete s.flags[key]; changed = true
      return
    }

    const level = W.levelOf(server, flag.dim)
    const pos = W.blockPos(flag.x, flag.y, flag.z)
    if (level == null || !level.isLoaded(pos)) return // paused while unloaded

    // Destroyed by something other than a player (explosion, piston...).
    if (W.blockIdAt(level, pos) !== flag.item) {
      delete s.flags[key]; changed = true
      server.tell(Text.green('⚑ ' + W.name(owner) + '\'s flag at ' + flagPosText(flag) + ' was destroyed.'))
      return
    }

    flag.ticksLeft -= 20
    changed = true

    if (flag.ticksLeft === 5 * 60 * 20 || flag.ticksLeft === 60 * 20) {
      W.tellNation(target, Text.red('⚑ ' + W.name(owner) + '\'s flag at ' + flagPosText(flag) + ' completes in ' + flagTimeText(flag) + '!'))
    }
    if (flag.ticksLeft > 0) return

    // Countdown finished.
    const chunks = flagAffectedChunks(server, flag, tier)
    if (flag.mode === 'occupy') {
      chunks.forEach(ck => {
        const parts = ck.split('|')
        s.occupations[ck] = { by: flag.owner, from: flag.target, dim: flag.dim, cx: parseInt(parts[parts.length - 2]), cz: parseInt(parts[parts.length - 1]) }
      })
      server.tell(Text.darkRed('⚑ ' + W.name(owner) + ' has occupied ' + chunks.length + ' chunks of ' + W.name(target) + '\'s land!').bold())
    } else {
      chunks.forEach(ck => { delete s.occupations[ck] })
      server.tell(Text.green('⚑ ' + W.name(owner) + ' has liberated ' + chunks.length + ' chunks from ' + W.name(target) + '!'))
    }
    level.removeBlock(pos, false)
    delete s.flags[key]
  })

  if (changed) W.save(server)
})
