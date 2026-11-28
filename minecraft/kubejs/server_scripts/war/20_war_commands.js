// priority: 800
// War system: /war commands
//   /war declare <nation>    leader only, costs WarConfig.declareCost. The defender's allies join automatically.
//   /war peace <nation>      offer peace; the war ends when both leaders have offered
//   /war surrender <nation>  end the war immediately as the loser
//   /war status              list all running wars
//   /war admin end <a> <b>   (op) force-end a war
// Peace/surrender transfer occupied chunks (see 40_war_flags.js). TODO: treaty terms + reparations.

ServerEvents.commandRegistry(event => {
  const Commands = event.commands
  const Arguments = event.arguments
  const W = global.War
  const C = global.WarConfig

  const suggestNations = (ctx, builder) => {
    W.activeNations().forEach(t => builder.suggest(W.name(t)))
    return builder.buildFuture()
  }

  // Resolves the calling player's nation + target nation, or tells them what's wrong.
  const resolve = (ctx, requireLeader) => {
    const player = ctx.source.getPlayerOrException()
    const mine = W.teamOf(player.getUUID())
    const targetName = String(Arguments.WORD.getResult(ctx, 'nation'))
    const target = W.teamByName(targetName)
    if (mine == null) { player.tell(Text.red('You are not part of a nation.')); return null }
    if (requireLeader && !W.isLeader(mine, player.getUUID())) { player.tell(Text.red('Only your nation\'s leader can do that.')); return null }
    if (target == null || !W.isActiveNation(target)) { player.tell(Text.red('No nation called "' + targetName + '".')); return null }
    if (W.id(target) === W.id(mine)) { player.tell(Text.red('That is your own nation.')); return null }
    return { player: player, mine: mine, target: target, server: ctx.source.getServer() }
  }

  const declare = ctx => {
    const r = resolve(ctx, true)
    if (r == null) return 0
    if (W.atWar(r.server, r.mine, r.target)) { r.player.tell(Text.red('You are already at war with ' + W.name(r.target) + '.')); return 0 }
    if (W.isAllied(r.mine, r.target)) { r.player.tell(Text.red('You cannot declare war on an ally. Break the alliance first.')); return 0 }

    if (!W.tryCharge(r.player.getUUID(), C.declareCost)) {
      r.player.tell(Text.red('Declaring war costs ' + W.formatCoins(C.declareCost) + '. Your bank account has ' + W.formatCoins(W.balance(r.player.getUUID())) + '.'))
      return 0
    }

    W.startWar(r.server, r.mine, r.target)
    r.server.tell(Text.darkRed('⚔ ' + W.name(r.mine) + ' has declared war on ' + W.name(r.target) + '!').bold())

    // Allies of the defender automatically join against the attacker.
    W.activeNations().forEach(ally => {
      if (W.id(ally) === W.id(r.mine) || W.id(ally) === W.id(r.target)) return
      if (!W.isAllied(ally, r.target) || W.isAllied(ally, r.mine)) return
      if (W.atWar(r.server, r.mine, ally)) return
      W.startWar(r.server, r.mine, ally)
      r.server.tell(Text.red('⚔ ' + W.name(ally) + ' joins the war on the side of its ally ' + W.name(r.target) + '!'))
    })
    return 1
  }

  const peace = ctx => {
    const r = resolve(ctx, true)
    if (r == null) return 0
    if (!W.atWar(r.server, r.mine, r.target)) { r.player.tell(Text.red('You are not at war with ' + W.name(r.target) + '.')); return 0 }

    const s = W.getState(r.server)
    const mineId = W.id(r.mine)
    const targetId = W.id(r.target)
    if (s.peace[targetId + '>' + mineId]) {
      const moved = W.endWar(r.server, r.mine, r.target, true)
      r.server.tell(Text.green('☮ ' + W.name(r.mine) + ' and ' + W.name(r.target) + ' have signed a peace treaty.' + (moved > 0 ? ' ' + moved + ' occupied chunks changed hands.' : '')))
      return 1
    }
    s.peace[mineId + '>' + targetId] = true
    W.save(r.server)
    r.player.tell(Text.yellow('Peace offered to ' + W.name(r.target) + '. The war ends once they accept with /war peace ' + W.name(r.mine) + '.'))
    W.tellNation(r.target, Text.yellow(W.name(r.mine) + ' offers peace. Your leader can accept with /war peace ' + W.name(r.mine) + '.'))
    return 1
  }

  const surrender = ctx => {
    const r = resolve(ctx, true)
    if (r == null) return 0
    if (!W.atWar(r.server, r.mine, r.target)) { r.player.tell(Text.red('You are not at war with ' + W.name(r.target) + '.')); return 0 }
    const moved = W.endWar(r.server, r.mine, r.target, true)
    r.server.tell(Text.gold('🏳 ' + W.name(r.mine) + ' has surrendered to ' + W.name(r.target) + '.' + (moved > 0 ? ' ' + moved + ' occupied chunks changed hands.' : '')))
    return 1
  }

  const status = ctx => {
    const server = ctx.source.getServer()
    const wars = W.getState(server).wars
    const keys = Object.keys(wars)
    if (keys.length === 0) { ctx.source.sendSystemMessage(Text.green('The world is at peace.')); return 1 }
    ctx.source.sendSystemMessage(Text.gold('Active wars:'))
    keys.forEach(k => {
      const w = wars[k]
      const a = W.teamById(w.attacker)
      const d = W.teamById(w.defender)
      const days = Math.floor((Date.now() - w.since) / 86400000)
      const occA = W.countOccupied(server, w.attacker, w.defender)
      const occD = W.countOccupied(server, w.defender, w.attacker)
      ctx.source.sendSystemMessage(Text.red(' ⚔ ' + (a ? W.name(a) : '?') + ' vs ' + (d ? W.name(d) : '?') + ' (' + days + ' days, occupied chunks ' + occA + ' : ' + occD + ')'))
    })
    return 1
  }

  const adminEnd = ctx => {
    const server = ctx.source.getServer()
    const a = W.teamByName(String(Arguments.WORD.getResult(ctx, 'a')))
    const b = W.teamByName(String(Arguments.WORD.getResult(ctx, 'b')))
    if (a == null || b == null || !W.atWar(server, a, b)) { ctx.source.sendSystemMessage(Text.red('No such war.')); return 0 }
    W.endWar(server, a, b, false) // admin end: occupations are discarded, nothing changes hands
    server.tell(Text.gray('An admin has ended the war between ' + W.name(a) + ' and ' + W.name(b) + '.'))
    return 1
  }

  const nationArg = name => Commands.argument(name, Arguments.WORD.create(event)).suggests(suggestNations)

  event.register(Commands.literal('war')
    .then(Commands.literal('declare').then(nationArg('nation').executes(declare)))
    .then(Commands.literal('peace').then(nationArg('nation').executes(peace)))
    .then(Commands.literal('surrender').then(nationArg('nation').executes(surrender)))
    .then(Commands.literal('status').executes(status))
    .then(Commands.literal('admin')
      .requires(src => src.hasPermission(2))
      .then(Commands.literal('end').then(nationArg('a').then(nationArg('b').executes(adminEnd)))))
  )
})
