// War flag recipes: each tier needs the previous flag + a higher industrial era.
// Basic = era 1 (vanilla), Industrial = era 2 (Create + IE steel), HQ = era 3 (IE electronics).

ServerEvents.recipes(event => {
  event.shaped('kubejs:war_flag_basic', [
    'WWI',
    'WWI',
    '  I'
  ], {
    W: '#minecraft:wool',
    I: 'minecraft:iron_ingot'
  }).id('kubejs:war_flag_basic')

  event.shaped('kubejs:war_flag_industrial', [
    'BPB',
    'SFS',
    ' S '
  ], {
    F: 'kubejs:war_flag_basic',
    P: 'create:precision_mechanism',
    B: 'create:brass_ingot',
    S: 'immersiveengineering:ingot_steel'
  }).id('kubejs:war_flag_industrial')

  event.shaped('kubejs:war_flag_hq', [
    'ECE',
    'PFP',
    'PPP'
  ], {
    F: 'kubejs:war_flag_industrial',
    E: 'immersiveengineering:component_electronic',
    C: 'immersiveengineering:circuit_board',
    P: 'immersiveengineering:plate_steel'
  }).id('kubejs:war_flag_hq')
})
