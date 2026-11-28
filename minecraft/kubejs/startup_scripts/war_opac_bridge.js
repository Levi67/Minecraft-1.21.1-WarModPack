// War system: OPAC bridge
// Registers a chunk access overrider with Open Parties and Claims, so nations
// at war can break, place and interact inside each other's claims.
// The actual "are these two at war?" check lives in server_scripts/war/10_war_core.js
// and is exposed as global.warCanAccessClaim (it may be undefined until server scripts load).

const OPACAddonRegisterEvent = Java.loadClass('xaero.pac.common.event.api.v2.OPACServerAddonRegisterEvent')
const ChunkAccessOverride = Java.loadClass('xaero.pac.common.server.claims.protection.override.api.ChunkAccessOverride')
const ChunkAccessOverrideType = Java.loadClass('xaero.pac.common.server.claims.protection.override.api.ChunkAccessOverrideType')

const WAR_ALLOW = new ChunkAccessOverride(ChunkAccessOverrideType.ALLOW)
const WAR_PASS = new ChunkAccessOverride(ChunkAccessOverrideType.PASS)

NativeEvents.onEvent(OPACAddonRegisterEvent, event => {
  event.getContext().getChunkAccessOverriderManagerAPI().register({
    getName: () => 'war_nations',
    overrideChunkAccess: (dimension, chunkX, chunkZ, claimConfig, accessor, accessorId, server, previous) => {
      const fallback = previous ? previous : WAR_PASS
      const check = global.warCanAccessClaim
      if (!check || !claimConfig || !accessorId) return fallback
      try {
        return check(server, claimConfig.getPlayerId(), accessorId) ? WAR_ALLOW : fallback
      } catch (e) {
        console.error('[war] chunk access override failed: ' + e)
        return fallback
      }
    }
  })
  console.info('[war] Registered OPAC chunk access overrider')
})
