'use client';

import { useState } from 'react';
import type { OptimizationConfig } from '@/lib/types';

interface ParameterFormProps {
  onSubmit: (teamName: string, email: string, config: OptimizationConfig) => void;
  isSubmitting: boolean;
}

interface FieldProps {
  label: string;
  tooltip: string;
  children: React.ReactNode;
}

function Field({ label, tooltip, children }: FieldProps) {
  return (
    <div className="group">
      <div className="flex items-center gap-1.5 mb-1.5">
        <label className="text-xs font-medium text-slate-400 tracking-wide">{label}</label>
        <div className="relative cursor-help">
          <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5 text-slate-600 hover:text-slate-400 transition-colors">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 7v5M8 5.5v-.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-slate-800 border border-slate-700 text-slate-300 text-xs p-2 rounded shadow-xl opacity-0 group-hover:opacity-100 invisible group-hover:visible transition-all duration-150 z-50 pointer-events-none">
            {tooltip}
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}

function NumberInput({
  value,
  onChange,
  min,
  max,
  step,
  placeholder,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
}) {
  return (
    <input
      type="number"
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
      min={min}
      max={max}
      step={step}
      placeholder={placeholder}
      className="w-full bg-slate-900 border border-slate-700 hover:border-slate-600 focus:border-cyan-500 text-slate-100 text-sm rounded px-3 py-2 transition-colors font-mono"
    />
  );
}

function SelectInput({
  value,
  onChange,
  options,
}: {
  value: string | number;
  onChange: (v: string) => void;
  options: { label: string; value: string | number }[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-slate-900 border border-slate-700 hover:border-slate-600 focus:border-cyan-500 text-slate-100 text-sm rounded px-3 py-2 transition-colors"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function SectionHeader({ title, subtitle, icon }: { title: string; subtitle: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 mb-5">
      <div className="w-8 h-8 rounded bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 flex-shrink-0 mt-0.5">
        {icon}
      </div>
      <div>
        <h3 className="text-sm font-bold text-white tracking-wider">{title}</h3>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>
    </div>
  );
}

const DEFAULT_MATERIAL = { E_mod: 200e9, nu: 0.3, penalty: 3.0 };

interface Preset {
  name: string;
  description: string;
  config: OptimizationConfig;
}

const PRESETS: Preset[] = [
  {
    name: 'Cantilever Beam',
    description: 'Classic horizontal beam, fixed left face, downward load at right',
    config: {
      mesh: { Lx: 1.0, Ly: 0.2, Lz: 0.1, nx: 20, ny: 4, nz: 3 },
      material: DEFAULT_MATERIAL,
      boundary: { fix_axis: 0, fix_coord: 0 },
      load: { type: 'distributed', axis: 0, coord: 1.0, direction: 1, total: -10000 },
      optimizer: { volume_fraction: 0.3, filter_radius: 0.02, n_iterations: 50, initial_density: 0.3 },
    },
  },
  {
    name: 'Short Column',
    description: 'Cubic column, fixed bottom face, compressive load from top',
    config: {
      mesh: { Lx: 0.4, Ly: 0.4, Lz: 0.4, nx: 8, ny: 8, nz: 8 },
      material: DEFAULT_MATERIAL,
      boundary: { fix_axis: 1, fix_coord: 0 },
      load: { type: 'distributed', axis: 1, coord: 0.4, direction: 1, total: -10000 },
      optimizer: { volume_fraction: 0.25, filter_radius: 0.05, n_iterations: 60, initial_density: 0.25 },
    },
  },
  {
    name: 'Wide Plate',
    description: 'Wide shallow plate, fixed left face, downward load at right',
    config: {
      mesh: { Lx: 1.0, Ly: 0.1, Lz: 0.6, nx: 20, ny: 2, nz: 12 },
      material: DEFAULT_MATERIAL,
      boundary: { fix_axis: 0, fix_coord: 0 },
      load: { type: 'distributed', axis: 0, coord: 1.0, direction: 1, total: -10000 },
      optimizer: { volume_fraction: 0.35, filter_radius: 0.03, n_iterations: 50, initial_density: 0.35 },
    },
  },
];

const DEFAULT_CONFIG: OptimizationConfig = PRESETS[0].config;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ParameterForm({ onSubmit, isSubmitting }: ParameterFormProps) {
  const [teamName, setTeamName] = useState('');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [config, setConfig] = useState<OptimizationConfig>(DEFAULT_CONFIG);
  const [activePreset, setActivePreset] = useState<number | null>(0);

  function applyPreset(index: number) {
    setConfig(PRESETS[index].config);
    setActivePreset(index);
  }

  function updateMesh(key: keyof typeof config.mesh, val: number) {
    setConfig((c) => ({ ...c, mesh: { ...c.mesh, [key]: val } }));
    setActivePreset(null);
  }
  function updateMaterial(key: keyof typeof config.material, val: number) {
    setConfig((c) => ({ ...c, material: { ...c.material, [key]: val } }));
    setActivePreset(null);
  }
  function updateBoundary(key: keyof typeof config.boundary, val: number) {
    setConfig((c) => ({ ...c, boundary: { ...c.boundary, [key]: val } }));
    setActivePreset(null);
  }
  function updateLoad(key: keyof typeof config.load, val: number | string) {
    setConfig((c) => ({ ...c, load: { ...c.load, [key]: val } }));
    setActivePreset(null);
  }
  function updateOptimizer(key: keyof typeof config.optimizer, val: number) {
    setConfig((c) => ({ ...c, optimizer: { ...c.optimizer, [key]: val } }));
    setActivePreset(null);
  }

  const elementCount = config.mesh.nx * config.mesh.ny * config.mesh.nz;
  const estMinutes = Math.max(0.5, (elementCount * config.optimizer.n_iterations) / 5000).toFixed(1);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Validate email
    if (!email.trim()) {
      setEmailError('Email is required');
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setEmailError('Please enter a valid email address');
      return;
    }
    setEmailError(null);
    onSubmit(teamName, email, config);
  }

  const axisOptions = [
    { label: 'X axis', value: 0 },
    { label: 'Y axis', value: 1 },
    { label: 'Z axis', value: 2 },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Preset Scenarios */}
      <div className="p-5 rounded-lg bg-slate-900/60 border border-slate-700">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-2 h-2 rounded-full bg-amber-400" />
          <span className="text-sm font-bold text-amber-400 tracking-widest">PRESET SCENARIOS</span>
        </div>
        <p className="text-xs text-slate-500 mb-4">Select a preset to auto-fill all parameters, or configure manually below.</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {PRESETS.map((preset, idx) => {
            const isActive = activePreset === idx;
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => applyPreset(idx)}
                className={`text-left p-4 rounded-lg border transition-all duration-200 ${
                  isActive
                    ? 'bg-cyan-500/15 border-cyan-500/60 shadow-[0_0_12px_rgba(6,182,212,0.15)]'
                    : 'bg-slate-950/50 border-slate-700 hover:border-slate-600 hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className={`text-sm font-bold ${isActive ? 'text-cyan-400' : 'text-slate-200'}`}>
                    {preset.name}
                  </span>
                  {isActive && (
                    <span className="text-xs font-mono bg-cyan-500/20 text-cyan-400 px-1.5 py-0.5 rounded">
                      ACTIVE
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">{preset.description}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  <span className="text-xs font-mono text-slate-600 bg-slate-900 px-1.5 py-0.5 rounded">
                    {preset.config.mesh.nx}×{preset.config.mesh.ny}×{preset.config.mesh.nz}
                  </span>
                  <span className="text-xs font-mono text-slate-600 bg-slate-900 px-1.5 py-0.5 rounded">
                    Vf={Math.round(preset.config.optimizer.volume_fraction * 100)}%
                  </span>
                  <span className="text-xs font-mono text-slate-600 bg-slate-900 px-1.5 py-0.5 rounded">
                    {preset.config.optimizer.n_iterations} iters
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Team Name + Email */}
      <div className="p-5 rounded-lg bg-slate-900/60 border border-cyan-500/20">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-2 h-2 rounded-full bg-cyan-400" />
          <span className="text-sm font-bold text-cyan-400 tracking-widest">TEAM IDENTIFICATION</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Team Name" tooltip="Your team name that will appear on the leaderboard">
            <input
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="e.g. TopOpt Warriors"
              required
              className="w-full bg-slate-900 border border-slate-700 hover:border-slate-600 focus:border-cyan-500 text-slate-100 text-sm rounded px-3 py-2 transition-colors"
            />
          </Field>
          <div>
            <Field label="Email Address" tooltip="Required for team identification. Used by judges only, not shown on public leaderboard.">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError(null);
                }}
                placeholder="e.g. team@university.edu"
                required
                className={`w-full bg-slate-900 border hover:border-slate-600 focus:border-cyan-500 text-slate-100 text-sm rounded px-3 py-2 transition-colors ${
                  emailError ? 'border-red-500' : 'border-slate-700'
                }`}
              />
            </Field>
            {emailError && (
              <p className="text-xs text-red-400 mt-1">{emailError}</p>
            )}
          </div>
        </div>
      </div>

      {/* Mesh Configuration */}
      <div className="p-5 rounded-lg bg-slate-900/60 border border-slate-800">
        <SectionHeader
          title="MESH CONFIGURATION"
          subtitle="Define the 3D design domain dimensions and element count"
          icon={
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-4 h-4">
              <rect x="1" y="1" width="6" height="6" rx="0.5" />
              <rect x="9" y="1" width="6" height="6" rx="0.5" />
              <rect x="1" y="9" width="6" height="6" rx="0.5" />
              <rect x="9" y="9" width="6" height="6" rx="0.5" />
            </svg>
          }
        />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <Field label="Length Lx (m)" tooltip="Domain length in X direction. Default: 1.0m (main beam axis)">
            <NumberInput value={config.mesh.Lx} onChange={(v) => updateMesh('Lx', v)} min={0.01} step={0.1} />
          </Field>
          <Field label="Height Ly (m)" tooltip="Domain height in Y direction. Default: 0.2m">
            <NumberInput value={config.mesh.Ly} onChange={(v) => updateMesh('Ly', v)} min={0.01} step={0.05} />
          </Field>
          <Field label="Depth Lz (m)" tooltip="Domain depth in Z direction. Default: 0.1m">
            <NumberInput value={config.mesh.Lz} onChange={(v) => updateMesh('Lz', v)} min={0.01} step={0.05} />
          </Field>
          <Field label="Elements nx" tooltip="Number of elements along X. More elements = finer resolution but slower.">
            <NumberInput value={config.mesh.nx} onChange={(v) => updateMesh('nx', Math.max(2, Math.floor(v)))} min={2} max={60} step={1} />
          </Field>
          <Field label="Elements ny" tooltip="Number of elements along Y. Recommended: ~ny = 0.2*nx for aspect ratio.">
            <NumberInput value={config.mesh.ny} onChange={(v) => updateMesh('ny', Math.max(2, Math.floor(v)))} min={2} max={30} step={1} />
          </Field>
          <Field label="Elements nz" tooltip="Number of elements along Z. Recommended: ~nz = 0.1*nx for aspect ratio.">
            <NumberInput value={config.mesh.nz} onChange={(v) => updateMesh('nz', Math.max(2, Math.floor(v)))} min={2} max={30} step={1} />
          </Field>
        </div>
        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 font-mono bg-slate-950/50 rounded px-3 py-2">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-3.5 h-3.5 text-slate-600">
            <circle cx="8" cy="8" r="7" />
            <path d="M8 7v5M8 5.5v-.5" strokeLinecap="round" />
          </svg>
          <span>Total elements: <span className="text-slate-300">{elementCount.toLocaleString()}</span></span>
          <span className="mx-2 text-slate-700">|</span>
          <span>Est. runtime: <span className="text-slate-300">~{estMinutes} min</span></span>
        </div>
      </div>

      {/* Material Properties */}
      <div className="p-5 rounded-lg bg-slate-900/60 border border-slate-800">
        <SectionHeader
          title="MATERIAL PROPERTIES"
          subtitle="Elastic constants and SIMP penalization"
          icon={
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-4 h-4">
              <path d="M8 1l7 4v6l-7 4-7-4V5L8 1z" />
              <path d="M8 5l3.5 2v4L8 13 4.5 11V7L8 5z" />
            </svg>
          }
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Young's Modulus (Pa)" tooltip="Elastic modulus of the base material. 200e9 Pa = 200 GPa (steel). Higher = stiffer material.">
            <NumberInput value={config.material.E_mod} onChange={(v) => updateMaterial('E_mod', v)} min={1e6} step={1e9} />
          </Field>
          <Field label="Poisson's Ratio ν" tooltip="Ratio of transverse to axial strain. Steel: 0.3. Range: 0.0 to 0.49.">
            <NumberInput value={config.material.nu} onChange={(v) => updateMaterial('nu', Math.min(0.49, Math.max(0, v)))} min={0} max={0.49} step={0.01} />
          </Field>
          <Field label="SIMP Penalty p" tooltip="Penalization exponent. p=3 is standard. Higher values produce crisper (more 0/1) designs but may reduce convergence.">
            <NumberInput value={config.material.penalty} onChange={(v) => updateMaterial('penalty', v)} min={1} max={5} step={0.5} />
          </Field>
        </div>
      </div>

      {/* Boundary Conditions */}
      <div className="p-5 rounded-lg bg-slate-900/60 border border-slate-800">
        <SectionHeader
          title="BOUNDARY CONDITIONS"
          subtitle="Fixed face definition (Dirichlet BC)"
          icon={
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-4 h-4">
              <path d="M2 2h4v12H2zM10 5l4 3-4 3" />
            </svg>
          }
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Fixed Face Axis" tooltip="Which axis the fixed face is perpendicular to. Axis=0 (X) means the face at x=coord is fixed.">
            <SelectInput
              value={config.boundary.fix_axis}
              onChange={(v) => updateBoundary('fix_axis', parseInt(v))}
              options={axisOptions}
            />
          </Field>
          <Field label="Fixed Face Coordinate" tooltip="Position along the selected axis where the face is clamped. E.g., fix_axis=0, fix_coord=0.0 clamps the left (x=0) face.">
            <NumberInput value={config.boundary.fix_coord} onChange={(v) => updateBoundary('fix_coord', v)} step={0.1} />
          </Field>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          All nodes on the selected face will have all 3 DOFs fixed (cantilever-style clamped support).
        </p>
      </div>

      {/* Load Configuration */}
      <div className="p-5 rounded-lg bg-slate-900/60 border border-slate-800">
        <SectionHeader
          title="LOAD CONFIGURATION"
          subtitle="Applied force definition"
          icon={
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-4 h-4">
              <path d="M8 2v8M8 10l-3-3M8 10l3-3M2 14h12" strokeLinecap="round" />
            </svg>
          }
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <Field label="Load Type" tooltip="Distributed: load spread over all nodes on face. Point: concentrated load at nearest node.">
            <SelectInput
              value={config.load.type}
              onChange={(v) => updateLoad('type', v as 'distributed' | 'point')}
              options={[
                { label: 'Distributed (face load)', value: 'distributed' },
                { label: 'Point load', value: 'point' },
              ]}
            />
          </Field>
          <Field label="Total Force (N)" tooltip="Total force magnitude in Newtons. Use negative for downward/opposing direction loads.">
            <NumberInput value={config.load.total} onChange={(v) => updateLoad('total', v)} step={1000} />
          </Field>
          <Field label="Load Face Axis" tooltip="Which axis the loaded face is perpendicular to. Axis=0 means load is applied at x=coord.">
            <SelectInput
              value={config.load.axis}
              onChange={(v) => updateLoad('axis', parseInt(v))}
              options={axisOptions}
            />
          </Field>
          <Field label="Load Face Coordinate" tooltip="Position of the loaded face. E.g., axis=0, coord=1.0 loads the right (x=Lx) face.">
            <NumberInput value={config.load.coord} onChange={(v) => updateLoad('coord', v)} step={0.1} />
          </Field>
          <Field label="Force Direction" tooltip="Direction of the applied force. 0=X, 1=Y, 2=Z. Use negative DOF offset for negative direction.">
            <SelectInput
              value={config.load.direction}
              onChange={(v) => updateLoad('direction', parseInt(v))}
              options={[
                { label: 'X direction (0)', value: 0 },
                { label: 'Y direction (1)', value: 1 },
                { label: 'Z direction (2)', value: 2 },
              ]}
            />
          </Field>
        </div>
        <div className="p-3 rounded bg-slate-950/50 border border-slate-800 text-xs text-slate-500">
          <span className="text-slate-400 font-medium">Tip:</span> For a classic cantilever beam: fix x=0 face, apply distributed load in Y direction at x=Lx.
        </div>
      </div>

      {/* Optimizer Settings */}
      <div className="p-5 rounded-lg bg-slate-900/60 border border-slate-800">
        <SectionHeader
          title="OPTIMIZER SETTINGS"
          subtitle="SIMP optimization hyperparameters"
          icon={
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-4 h-4">
              <path d="M8 1v2M8 13v2M1 8h2M13 8h2" strokeLinecap="round" />
              <circle cx="8" cy="8" r="4" />
              <circle cx="8" cy="8" r="1.5" fill="currentColor" />
            </svg>
          }
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Volume Fraction" tooltip="Target fraction of the design domain to fill with material. 0.3 = 30% solid. Lower = more material removed, harder to converge.">
            <div className="space-y-2">
              <NumberInput value={config.optimizer.volume_fraction} onChange={(v) => updateOptimizer('volume_fraction', Math.min(0.99, Math.max(0.01, v)))} min={0.01} max={0.99} step={0.05} />
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-600 to-cyan-400 rounded-full transition-all duration-200"
                    style={{ width: `${config.optimizer.volume_fraction * 100}%` }}
                  />
                </div>
                <span>{(config.optimizer.volume_fraction * 100).toFixed(0)}%</span>
              </div>
            </div>
          </Field>
          <Field label="Filter Radius (m)" tooltip="Density filter radius to prevent checkerboard patterns. Should be 2-3x element size. Larger = smoother design.">
            <NumberInput value={config.optimizer.filter_radius} onChange={(v) => updateOptimizer('filter_radius', v)} min={0.001} step={0.005} />
          </Field>
          <Field label="Iterations" tooltip="Number of optimization iterations. 50 is usually enough for convergence. More = finer result but slower.">
            <div className="space-y-2">
              <NumberInput value={config.optimizer.n_iterations} onChange={(v) => updateOptimizer('n_iterations', Math.max(5, Math.floor(v)))} min={5} max={200} step={10} />
              <input
                type="range"
                min={5}
                max={200}
                step={5}
                value={config.optimizer.n_iterations}
                onChange={(e) => updateOptimizer('n_iterations', parseInt(e.target.value))}
                className="w-full accent-cyan-500 h-1 bg-slate-800 rounded"
              />
            </div>
          </Field>
          <Field label="Initial Density" tooltip="Starting density for all elements. Usually set equal to volume_fraction for faster convergence.">
            <NumberInput value={config.optimizer.initial_density} onChange={(v) => updateOptimizer('initial_density', Math.min(1, Math.max(0.01, v)))} min={0.01} max={1.0} step={0.05} />
          </Field>
        </div>
      </div>

      {/* Submit Button */}
      <div className="pt-2">
        <button
          type="submit"
          disabled={isSubmitting || !teamName.trim()}
          className="w-full relative py-4 rounded-lg font-bold text-sm tracking-widest transition-all duration-200 overflow-hidden
            disabled:opacity-50 disabled:cursor-not-allowed
            bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-700
            text-slate-950 disabled:text-slate-500"
        >
          {isSubmitting ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" className="opacity-25" />
                <path d="M4 12a8 8 0 018-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
              LAUNCHING OPTIMIZATION...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
              LAUNCH OPTIMIZATION
            </span>
          )}
        </button>
        {!teamName.trim() && (
          <p className="text-center text-xs text-slate-500 mt-2">Enter a team name to continue</p>
        )}
      </div>
    </form>
  );
}
