// priority: 900
// War system: core state + helpers shared by the other war scripts (exposed as global.War).
// Startup script: changes here need a game restart, /reload is not enough.
// Nations = FTB Teams (OPAC uses FTB Teams as its party system, see DESIGN.md).
// War state is stored in the server's KubeJS persistent data as JSON under "war_state".

const FTBTeamsAPI = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI')
const OpenPACServerAPI = Java.loadClass('xaero.pac.common.server.api.OpenPACServerAPI')
const Numismatics = Java.loadClass('dev.ithundxr.createnumismatics.Numismatics')
const JUUID = Java.loadClass('java.util.UUID')

const War = {}
global.War = War

// ---------- persistent state ----------
// state = { wars: { "<idA>|<idB>": { attacker, defender, since } }, peace: { "<fromId>><toId>": true } }

// This lives in a startup script (server scripts can't write to `global`), so it survives
// switching worlds in singleplayer: the cache is tied to the current server instance.
War.state = null
War.stateServer = null

War.getState = server => {
  if (War.state == null || War.stateServer !== server) {
    War.stateServer = server
    const raw = String(server.persistentData.getString('war_state'))
    War.state = raw.length > 0 ? JSON.parse(raw) : {}
    if (!War.state.wars) War.state.wars = {}
    if (!War.state.peace) War.state.peace = {}
  }
  return War.state
}

War.save = server => {
  server.persistentData.putString('war_state', JSON.stringify(War.getState(server)))
}

// ---------- nations (FTB Teams) ----------

War.teams = () => FTBTeamsAPI.api().getManager()

War.teamOf = uuid => {
  if (!uuid) return null
  const opt = War.teams().getTeamForPlayerID(uuid)
  return opt.isPresent() ? opt.get() : null
}

War.teamById = id => {
  const opt = War.teams().getTeamByID(JUUID.fromString(id))
  return opt.isPresent() ? opt.get() : null
}

War.teamByName = name => {
  const opt = War.teams().getTeamByName(name)
  return opt.isPresent() ? opt.get() : null
}

War.id = team => String(team.getId().toString())
War.name = team => String(team.getShortName())

// A player's own player-team is only a nation while that player isn't in a party.
War.isActiveNation = team => {
  if (!team.isPlayerTeam()) return true
  const current = War.teamOf(team.getOwner())
  return current != null && War.id(current) === War.id(team)
}

War.activeNations = () => {
  const out = []
  War.teams().getTeams().forEach(t => { if (War.isActiveNation(t)) out.push(t) })
  return out
}

// Two nations are allied when each nation's owner has ally rank (or better) in the other.
War.isAllied = (a, b) => {
  if (!a || !b || War.id(a) === War.id(b)) return false
  return a.getRankForPlayer(b.getOwner()).isAllyOrBetter() && b.getRankForPlayer(a.getOwner()).isAllyOrBetter()
}

War.isLeader = (team, uuid) => team.getRankForPlayer(uuid).isOwner()

War.tellNation = (team, text) => {
  team.getOnlineMembers().forEach(p => p.tell(text))
}

// ---------- wars ----------

War.key = (a, b) => (a < b ? a + '|' + b : b + '|' + a)

War.atWarIds = (server, a, b) => {
  if (!a || !b || a === b) return false
  return War.getState(server).wars[War.key(a, b)] != null
}

War.atWar = (server, teamA, teamB) => {
  if (!teamA || !teamB) return false
  return War.atWarIds(server, War.id(teamA), War.id(teamB))
}

War.startWar = (server, attacker, defender) => {
  const s = War.getState(server)
  s.wars[War.key(War.id(attacker), War.id(defender))] = {
    attacker: War.id(attacker),
    defender: War.id(defender),
    since: Date.now()
  }
  War.save(server)
}

War.endWar = (server, a, b) => {
  const s = War.getState(server)
  const ia = War.id(a)
  const ib = War.id(b)
  delete s.wars[War.key(ia, ib)]
  delete s.peace[ia + '>' + ib]
  delete s.peace[ib + '>' + ia]
  War.save(server)
}

War.warsOf = (server, team) => {
  const id = War.id(team)
  const out = []
  const wars = War.getState(server).wars
  Object.keys(wars).forEach(k => {
    const w = wars[k]
    if (w.attacker === id || w.defender === id) out.push(w)
  })
  return out
}

// Called by the OPAC chunk access overrider (startup_scripts/war_opac_bridge.js).
global.warCanAccessClaim = (server, claimOwnerId, accessorId) => {
  return War.atWar(server, War.teamOf(claimOwnerId), War.teamOf(accessorId))
}

// ---------- claims (OPAC) ----------

// Returns { claimed: boolean, team: Team|null } for the chunk the entity stands in.
War.claimAt = entity => {
  const claims = OpenPACServerAPI.get(entity.getServer()).getServerClaimsManager()
  const claim = claims.get(entity.level().dimension().location(), entity.blockPosition())
  if (claim == null) return { claimed: false, team: null }
  return { claimed: true, team: War.teamOf(claim.getPlayerId()) }
}

// ---------- money (Numismatics) ----------

War.balance = uuid => {
  const acc = Numismatics.BANK.getAccount(uuid)
  return acc == null ? 0 : acc.getBalance()
}

War.tryCharge = (uuid, spurs) => {
  const acc = Numismatics.BANK.getAccount(uuid)
  if (acc == null || acc.getBalance() < spurs) return false
  acc.setBalance(acc.getBalance() - spurs)
  Numismatics.BANK.markBankDirty()
  return true
}

War.formatCoins = spurs => {
  const units = [['sun', 4096], ['crown', 512], ['cog', 64], ['sprocket', 16], ['bevel', 8], ['spur', 1]]
  const parts = []
  let rest = spurs
  units.forEach(u => {
    const n = Math.floor(rest / u[1])
    if (n > 0) {
      parts.push(n + ' ' + u[0] + (n > 1 ? 's' : ''))
      rest -= n * u[1]
    }
  })
  return parts.length > 0 ? parts.join(', ') : '0 spurs'
}
