export interface MeshConfig {
  Lx: number;
  Ly: number;
  Lz: number;
  nx: number;
  ny: number;
  nz: number;
}

export interface MaterialConfig {
  E_mod: number;
  nu: number;
  penalty: number;
}

export interface BoundaryConfig {
  fix_axis: number;
  fix_coord: number;
}

export interface LoadConfig {
  type: 'distributed' | 'point';
  axis: number;
  coord: number;
  direction: number;
  total: number;
  loc_x?: number;
  loc_y?: number;
  loc_z?: number;
}

export interface OptimizerConfig {
  volume_fraction: number;
  filter_radius: number;
  n_iterations: number;
  initial_density: number;
}

export interface OptimizationConfig {
  mesh: MeshConfig;
  material: MaterialConfig;
  boundary: BoundaryConfig;
  load: LoadConfig;
  optimizer: OptimizerConfig;
  output_dir?: string;
}

export interface JobMeta {
  id: string;
  teamName: string;
  email?: string;
  status: 'running' | 'completed' | 'failed';
  createdAt: string;
  completedAt?: string;
  config: OptimizationConfig;
  finalCompliance?: number;
  finalVolume?: number;
  n_iterations?: number;
  score?: number;
  error?: string;
}

export interface ProgressLine {
  type: 'progress';
  iteration: number;
  compliance: number;
  volume: number;
  density_change: number;
}

export interface StatusLine {
  type: 'status';
  message: string;
}

export interface ResultLine {
  type: 'result';
  compliance: number;
  volume: number;
  density: number[];
  nx: number;
  ny: number;
  nz: number;
  plot_path: string;
  history: {
    compliance: number[];
    volume: number[];
    density_change: number[];
    iteration: number[];
  };
}

export interface ErrorLine {
  type: 'error';
  message: string;
  traceback?: string;
}

export type OutputLine = ProgressLine | StatusLine | ResultLine | ErrorLine;

export interface LeaderboardEntry {
  id: string;
  teamName: string;
  email?: string;
  compliance: number;
  volume: number;
  n_iterations: number;
  createdAt: string;
  completedAt?: string;
  rank?: number;
  score?: number;
  rankChange?: number;
}
