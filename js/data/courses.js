// Default course list. The app copies this into localStorage on first run;
// after that, Settings edits the stored copy. Topic `id`s link topics to
// generators and bank questions, so keep them stable (names can change freely).
const t = (id, name) => ({ id, name });

export const DEFAULT_COURSES = [
  {
    id: 'elec', code: 'ENGN1218/2218', name: 'Electronics', weight: 4,
    topics: [
      t('kvl-kcl', 'KVL/KCL'), t('nodal-mesh', 'Nodal/mesh analysis'), t('thevenin', 'Thévenin/Norton'),
      t('transients', 'RC/RL transients'), t('phasors', 'AC phasors & impedance'), t('ac-power', 'AC power & power factor'),
      t('opamps', 'Op-amps'), t('diodes', 'Diodes'), t('transistors', 'BJT/MOSFET basics'), t('filters-bode', 'Filters & Bode plots'),
    ],
  },
  {
    id: 'mech', code: 'ENGN1217/2217', name: 'Mechanics', weight: 4,
    topics: [
      t('fbd', 'Free-body diagrams'), t('equilibrium', 'Equilibrium'), t('trusses', 'Trusses'), t('friction', 'Friction'),
      t('kinematics', 'Kinematics'), t('newton', "Newton's laws"), t('work-energy', 'Work-energy'), t('impulse-momentum', 'Impulse-momentum'),
      t('rot-dynamics', 'Rotational dynamics'), t('stress-strain', 'Stress/strain'), t('shear-moment', 'Shear & moment diagrams'),
      t('beam-bending', 'Beam bending'), t('torsion', 'Torsion'),
    ],
  },
  {
    id: 'sig', code: 'ENGN2228', name: 'Signals', weight: 4,
    topics: [
      t('properties', 'Signal properties'), t('lti', 'LTI systems'), t('convolution', 'Convolution'), t('fourier-series', 'Fourier series'),
      t('fourier-transform', 'Fourier transform'), t('laplace', 'Laplace transform'), t('z-transform', 'z-transform'),
      t('sampling', 'Sampling & aliasing'), t('filter-design', 'Filter design'), t('dft-fft', 'DFT/FFT'),
    ],
  },
  {
    id: 'thermo', code: 'ENGN2222', name: 'Thermodynamics', weight: 4,
    topics: [
      t('properties', 'Properties & states'), t('ideal-gas', 'Ideal gases'), t('tables', 'Property tables'),
      t('first-law-closed', 'First law (closed systems)'), t('first-law-open', 'First law (open systems)'), t('second-law', 'Second law'),
      t('entropy', 'Entropy'), t('carnot', 'Carnot'), t('rankine', 'Rankine cycle'), t('brayton', 'Brayton cycle'),
      t('refrigeration', 'Refrigeration cycles'), t('heat-transfer', 'Heat transfer basics'),
    ],
  },
  {
    id: 'prog', code: 'COMP1730', name: 'Programming', weight: 2,
    topics: [
      t('types', 'Python types'), t('control-flow', 'Control flow'), t('functions', 'Functions'), t('collections', 'Lists/dicts/strings'),
      t('files', 'Files'), t('numpy', 'NumPy basics'), t('debugging', 'Debugging'), t('what-prints', 'What does this code print'),
    ],
  },
  {
    id: 'calc', code: 'MATH1013/1014', name: 'Calculus', weight: 3,
    topics: [
      t('limits', 'Limits'), t('differentiation', 'Differentiation'), t('integration', 'Integration techniques'),
      t('applications', 'Applications of calculus'), t('series', 'Sequences & series'), t('taylor', 'Taylor series'),
      t('odes', 'First & second order ODEs'), t('partial', 'Partial derivatives'), t('complex', 'Complex numbers'),
    ],
  },
  {
    id: 'linalg', code: 'MATH1013/1014', name: 'Linear Algebra', weight: 3,
    topics: [
      t('systems', 'Linear systems & Gaussian elimination'), t('matrix-algebra', 'Matrix algebra'), t('determinants', 'Determinants'),
      t('vector-spaces', 'Vector spaces'), t('span-basis', 'Span/basis/dimension'), t('transformations', 'Linear transformations'),
      t('eigen', 'Eigenvalues & eigenvectors'),
    ],
  },
  {
    id: 'syseng', code: 'ENGN1211/2300/3300/3301', name: 'Systems Engineering', weight: 3,
    topics: [
      t('stakeholders', 'Stakeholder & requirements analysis'), t('lifecycle', 'System lifecycle / V-model'),
      t('functional', 'Functional decomposition'), t('trade-studies', 'Trade studies'), t('risk-fmea', 'Risk & FMEA'),
      t('vv', 'Verification & validation'), t('pm', 'Project management'),
    ],
  },
  {
    id: 'phys', code: 'PHYS1101', name: 'Physics', weight: 3,
    topics: [
      t('kinematics', 'Kinematics'), t('dynamics', 'Dynamics'), t('energy-momentum', 'Energy & momentum'), t('rotation', 'Rotation'),
      t('oscillations', 'Oscillations'), t('waves', 'Waves'), t('relativity', 'Special relativity basics'),
    ],
  },
  {
    id: 'arch', code: 'ENGN2219', name: 'Computer Architecture', weight: 2,
    topics: [
      t('number-systems', 'Number systems'), t('boolean', 'Boolean logic'), t('combinational', 'Combinational circuits'),
      t('sequential', 'Sequential circuits'), t('fsm', 'FSMs'), t('datapaths', 'Datapaths'), t('isa', 'Instruction sets & assembly'),
      t('pipelining', 'Pipelining'), t('caches', 'Caches'),
    ],
  },
  {
    id: 'energy', code: 'ENGN3516', name: 'Energy', weight: 4,
    topics: [
      t('resources', 'Energy resources'), t('efficiency', 'Conversion efficiencies'), t('thermal-plants', 'Thermal power plants'),
      t('renewables', 'Solar/wind/hydro'), t('storage', 'Storage'), t('capacity-factor', 'Capacity factor'), t('lcoe', 'LCOE'),
      t('emissions', 'Emissions'),
    ],
  },
  {
    id: 'astro', code: 'ASTR1003', name: 'Astronomy', weight: 1,
    topics: [
      t('celestial', 'Celestial sphere'), t('kepler', 'Kepler & orbits'), t('light', 'Light & spectra'),
      t('stellar-props', 'Stellar properties & HR diagram'), t('stellar-evolution', 'Stellar evolution'), t('galaxies', 'Galaxies'),
      t('cosmology', 'Cosmology'),
    ],
  },
  {
    id: 'ggm', code: 'MATH2301', name: 'Games, Graphs & Machines', weight: 2,
    topics: [
      t('graph-theory', 'Graph theory (paths, trees, colouring, Euler/Hamilton)'), t('games', 'Combinatorial games'),
      t('automata', 'Finite automata'), t('regular', 'Regular languages'), t('turing', 'Turing machines'),
    ],
  },
];
