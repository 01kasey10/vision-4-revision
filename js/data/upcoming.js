// Default upcoming (not yet taken) courses. Copied into state.upcoming on first run; editable in Settings.
// `prereqs` reference revision-course topics; `topics` are the course's likely topics. Topic ids that match a
// preview generator (js/generators/preview.js) get preview questions, and keep them after "graduating".
const t = (id, name) => ({ id, name });
const p = (courseId, topicId) => ({ courseId, topicId });

export const DEFAULT_UPCOMING = [
  {
    id: 'fluids', code: 'ENGN3224', name: 'Fluid Mechanics',
    description: 'Fluid statics and the conservation of mass, momentum and energy applied to flowing fluids; dimensional analysis; internal pipe flow and losses; boundary layers, lift and drag.',
    topics: [t('hydrostatics', 'Fluid properties & hydrostatics'), t('surface-forces', 'Forces on submerged surfaces & buoyancy'), t('bernoulli', 'Continuity & Bernoulli'),
      t('momentum', 'Momentum equation (control volumes)'), t('dimensional', 'Dimensional analysis & similitude'), t('pipe-flow', 'Pipe flow, Reynolds number & head loss'),
      t('boundary-layers', 'Boundary layers, lift & drag'), t('turbomachines', 'Pumps & turbines (intro)')],
    previewTopics: ['hydrostatics', 'bernoulli', 'pipe-flow'],
    prereqs: [p('mech', 'newton'), p('mech', 'impulse-momentum'), p('mech', 'work-energy'), p('thermo', 'first-law-open'), p('thermo', 'properties'),
      p('calc', 'integration'), p('calc', 'odes'), p('calc', 'partial'), p('phys', 'energy-momentum')],
  },
  {
    id: 'wind', code: 'ENGN4548', name: 'Wind Energy',
    description: 'Characterising the wind resource, the aerodynamics of wind turbines (actuator disc and blade element theory), turbine control, energy-yield estimation and wind-farm design.',
    topics: [t('resource', 'Wind resource & power density'), t('shear', 'Wind shear & turbulence'), t('actuator-disc', 'Actuator disc & Betz limit'),
      t('bem', 'Blade element momentum theory'), t('control', 'Turbine control & tip-speed ratio'), t('generators', 'Generators & converters for wind'),
      t('aep', 'Annual energy production'), t('wakes', 'Wakes & wind-farm layout')],
    previewTopics: ['resource', 'shear', 'control'],
    prereqs: [p('energy', 'renewables'), p('energy', 'capacity-factor'), p('energy', 'lcoe'), p('mech', 'rot-dynamics'), p('phys', 'rotation'),
      p('calc', 'integration'), p('elec', 'ac-power'), p('thermo', 'first-law-open')],
  },
  {
    id: 'powersys', code: 'ENGN4625', name: 'Power Systems & Power Electronics',
    description: 'Three-phase systems, per-unit analysis, transformers, transmission lines, power flow and faults, together with switch-mode converters (buck, boost, inverters) and their control.',
    topics: [t('three-phase', 'Three-phase circuits'), t('per-unit', 'Per-unit system'), t('transformers', 'Transformers'), t('lines', 'Transmission-line models'),
      t('power-flow', 'Power flow'), t('faults', 'Fault analysis'), t('dcdc', 'DC–DC converters'), t('inverters', 'Inverters & rectifiers')],
    previewTopics: ['three-phase', 'per-unit', 'dcdc'],
    prereqs: [p('elec', 'phasors'), p('elec', 'ac-power'), p('elec', 'kvl-kcl'), p('elec', 'thevenin'), p('elec', 'transistors'), p('elec', 'diodes'),
      p('elec', 'transients'), p('linalg', 'systems'), p('calc', 'complex'), p('sig', 'laplace')],
  },
  {
    id: 'pv', code: 'ENGN4524', name: 'Photovoltaics',
    description: 'The solar resource, semiconductor physics of solar cells, cell characteristics and loss mechanisms, modules and arrays, and PV system design and yield.',
    topics: [t('resource', 'Solar spectrum & irradiance'), t('bandgap', 'Semiconductors & band gaps'), t('junction', 'p–n junction & diode equation'),
      t('iv-curve', 'I–V curve, fill factor & efficiency'), t('losses', 'Loss mechanisms'), t('arrays', 'Modules, arrays & temperature effects'),
      t('shading', 'Shading & bypass diodes'), t('yield', 'System sizing & yield')],
    previewTopics: ['bandgap', 'iv-curve', 'arrays'],
    prereqs: [p('elec', 'diodes'), p('elec', 'kvl-kcl'), p('energy', 'renewables'), p('energy', 'capacity-factor'), p('astro', 'light'),
      p('calc', 'differentiation'), p('thermo', 'heat-transfer')],
  },
  {
    id: 'grid', code: 'ENGN4547', name: 'Grid Integration',
    description: 'Integrating variable renewable generation into power systems: frequency and voltage control, inertia, inverter-based resources, forecasting, storage for grid services, network constraints and markets.',
    topics: [t('frequency', 'Frequency control & droop'), t('inertia', 'Inertia & RoCoF'), t('voltage', 'Voltage regulation & reactive power'),
      t('ibr', 'Inverter-based resources'), t('variability', 'Variability & forecasting'), t('storage', 'Storage for grid services'),
      t('hosting', 'Network constraints & hosting capacity'), t('markets', 'Electricity markets & dispatch')],
    previewTopics: ['frequency', 'inertia', 'voltage'],
    prereqs: [p('elec', 'ac-power'), p('elec', 'phasors'), p('energy', 'storage'), p('energy', 'capacity-factor'), p('energy', 'renewables'),
      p('sig', 'lti'), p('calc', 'odes'), p('phys', 'rotation')],
  },
];
