"""Independent recomputation of ENGN3516 Energy answers (energy balances, NPV-based LCOE, stoichiometry)."""
import math

H = 8760


def chain(p):
    stages = [p['eb'], p['et'], p['eg'], p['etr'], p['em']]
    # propagate energy backwards from the motor output (MWh)
    e = p['Wout']
    inputs = []
    for eta in reversed(stages):
        e = e / eta
        inputs.append(e)
    fuel = inputs[-1]
    # transmission loss = input to T&D - output of T&D
    td_in, td_out = inputs[1], inputs[0]
    gen_out = inputs[1]  # = energy entering transmission
    return {'eta': p['Wout'] / fuel, 'Ein': fuel * 3.6, 'ePlant': gen_out / fuel, 'lossT': td_in - td_out}


def heat_rate(p):
    P, eta, hv, cf = p['P'], p['eta'], p['hv'], p['cf']
    fuel_MW = P / eta
    mdot = fuel_MW / hv  # MJ/s / MJ/kg
    return {'HR': fuel_MW * 3600 / P, 'mdot': mdot, 'annual': mdot * 3600 * H * cf / 1e9, 'Qrej': fuel_MW - P}


def renewables(p):
    if p['variant'] == 'wind':
        A = math.pi * (p['D'] / 2) ** 2
        Pw = 0.5 * 1.225 * A * p['ws'] ** 3
        Pe = Pw * p['Cp'] * p['eta']
        Pe12 = 0.5 * 1.225 * A * (1.2 * p['ws']) ** 3 * p['Cp'] * p['eta']
        return {'Pw': Pw / 1e6, 'Pe': Pe / 1e6, 'P12': Pe12 / 1e6}
    if p['variant'] == 'pv':
        Pr = 1000 * p['A'] * p['eta']
        Ed = Pr * p['psh'] * p['pr'] / 1000
        n = 1
        while n * Ed < p['target'] - 1e-12:
            n += 1
        return {'Pr': Pr, 'Ed': Ed, 'N': n}
    rho, g = 1000, 9.81
    P = p['eta'] * rho * g * p['Q'] * p['H']
    return {'P': P / 1e6, 'Qreq': p['Pt'] * 1e6 / (p['eta'] * rho * g * p['H']), 'Eday': P * 24 * 3600 / 3.6e9}


def storage(p):
    if p['variant'] == 'phes':
        E_J = 1000 * 9.81 * p['V'] * p['H']
        E = E_J / 3.6e9
        return {'E': E, 'Eout': E * p['eg'], 'Ein': E / p['ep'], 'hours': E * p['eg'] / p['Pg'], 'rt': (E * p['eg']) / (E / p['ep'])}
    usable = p['C'] * p['dod']
    return {'usable': usable, 't': usable * p['eta'] / p['Pl'], 'life': usable * p['cycles'] / 1000}


def capacity_factor(p):
    E = p['P'] * p['cf'] * 24 * 365
    return {'E': E / 1000, 'homes': math.floor(E / p['home']), 'cf2': p['E2'] / (p['P'] * 24 * 365)}


def lcoe(p):
    P, r, n = p['P'], p['r'], p['n']
    C = p['capex'] * P * 1000
    OM = p['om'] * P * 1000
    E = P * H * p['cf']
    pv_cost = C + sum(OM / (1 + r) ** t for t in range(1, n + 1))
    pv_energy = sum(E / (1 + r) ** t for t in range(1, n + 1))
    annuity = 1 / sum(1 / (1 + r) ** t for t in range(1, n + 1))  # CRF = 1 / annuity factor
    return {'crf': annuity, 'E': E / 1000, 'L1': pv_cost / pv_energy}


def emissions(p):
    co2 = p['cfrac'] * (12 + 2 * 16) / 12
    per_MJ_fuel = co2 / p['hv']
    I = per_MJ_fuel * (3600 / p['eta']) / 1000  # t per MWh_e
    return {'co2': co2, 'I': I, 'annual': I * p['Eann'] / 1e6, 'cost': I * p['price']}


VERIFIERS = {
    'energy.efficiency.chain': chain,
    'energy.thermal.heat-rate': heat_rate,
    'energy.renewables.wind-solar-hydro': renewables,
    'energy.storage.pumped-battery': storage,
    'energy.capacity-factor.annual': capacity_factor,
    'energy.lcoe.crf': lcoe,
    'energy.emissions.intensity': emissions,
}
