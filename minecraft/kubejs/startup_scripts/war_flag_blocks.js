// War system: war flag blocks (logic in server_scripts/war/40_war_flags.js, recipes in server_scripts/recipes/war_flags.js)
// TODO: custom textures/models. For now they use vanilla textures so they're recognisable.

StartupEvents.registry('block', event => {
  event.create('war_flag_basic')
    .displayName('Basic War Flag')
    .texture('minecraft:block/red_wool')
    .woodSoundType()
    .hardness(2.0)
    .resistance(3.0)

  event.create('war_flag_industrial')
    .displayName('Industrial War Flag')
    .texture('minecraft:block/black_wool')
    .woodSoundType()
    .hardness(4.0)
    .resistance(6.0)

  event.create('war_flag_hq')
    .displayName('Military HQ Flag')
    .texture('minecraft:block/gold_block')
    .stoneSoundType()
    .hardness(6.0)
    .resistance(9.0)
})
