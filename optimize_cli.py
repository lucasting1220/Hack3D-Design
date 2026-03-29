#!/usr/bin/env python3
"""
CLI wrapper for 3D SIMP Topology Optimization.
Reads JSON config from file path argument, streams progress as JSON lines to stdout.
"""

import sys
import os
import json
import traceback

# Add the optimization module directory to path
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '3D_SIMP_Topology_Optimization_Numpy-main'))

import numpy as np
import matplotlib
matplotlib.use('Agg')  # Non-interactive backend
import matplotlib.pyplot as plt


def emit(obj, file=None):
    """Write a JSON line to stdout (and optionally to a file)."""
    line = json.dumps(obj)
    print(line, flush=True)
    if file is not None:
        file.write(line + '\n')
        file.flush()


def run_optimization(config: dict, progress_file=None):
    """Run the optimization and stream progress."""
    from fem3d_numpy import HexFEMSolver3D
    from simp_numpy import SIMPOptimizer

    mesh_cfg = config.get('mesh', {})
    mat_cfg = config.get('material', {})
    bc_cfg = config.get('boundary', {})
    load_cfg = config.get('load', {})
    opt_cfg = config.get('optimizer', {})
    output_dir = config.get('output_dir', '/tmp/hack3d_results/default')

    os.makedirs(output_dir, exist_ok=True)

    # Mesh parameters
    Lx = float(mesh_cfg.get('Lx', 1.0))
    Ly = float(mesh_cfg.get('Ly', 0.2))
    Lz = float(mesh_cfg.get('Lz', 0.1))
    nx = int(mesh_cfg.get('nx', 20))
    ny = int(mesh_cfg.get('ny', 6))
    nz = int(mesh_cfg.get('nz', 4))

    # Material parameters
    E_mod = float(mat_cfg.get('E_mod', 200e9))
    nu = float(mat_cfg.get('nu', 0.3))
    penalty = float(mat_cfg.get('penalty', 3.0))

    # Boundary condition parameters
    fix_axis = int(bc_cfg.get('fix_axis', 0))
    fix_coord = float(bc_cfg.get('fix_coord', 0.0))

    # Load parameters
    load_type = load_cfg.get('type', 'distributed')
    load_axis = int(load_cfg.get('axis', 0))
    load_coord = float(load_cfg.get('coord', 1.0))
    load_direction = int(load_cfg.get('direction', 1))
    load_total = float(load_cfg.get('total', -1e4))

    # Optimizer parameters
    volume_fraction = float(opt_cfg.get('volume_fraction', 0.3))
    filter_radius = float(opt_cfg.get('filter_radius', 0.02))
    n_iterations = int(opt_cfg.get('n_iterations', 50))
    initial_density = float(opt_cfg.get('initial_density', 0.3))

    emit({"type": "status", "message": f"Setting up mesh {nx}x{ny}x{nz}..."}, progress_file)

    # Create FEM solver
    fem = HexFEMSolver3D(E_mod=E_mod, nu=nu, penalty=penalty)
    fem.set_mesh(Lx=Lx, Ly=Ly, Lz=Lz, nx=nx, ny=ny, nz=nz)

    emit({"type": "status", "message": f"Mesh ready: {fem.nodes_np.shape[0]} nodes, {fem.n_elems} elements"}, progress_file)

    # Apply boundary conditions
    fem.fix_face(axis=fix_axis, coord=fix_coord)

    # Apply load
    if load_type == 'distributed':
        fem.add_distributed_load(
            axis=load_axis,
            coord=load_coord,
            direction=load_direction,
            total=load_total
        )
    elif load_type == 'point':
        loc_x = float(load_cfg.get('loc_x', Lx))
        loc_y = float(load_cfg.get('loc_y', Ly / 2))
        loc_z = float(load_cfg.get('loc_z', Lz / 2))
        fem.add_point_load(
            location=(loc_x, loc_y, loc_z),
            direction=load_direction,
            magnitude=load_total
        )

    emit({"type": "status", "message": "Boundary conditions applied. Starting optimization..."}, progress_file)

    # Create optimizer
    optimizer = SIMPOptimizer(
        fem_solver=fem,
        initial_density=initial_density,
        volume_fraction=volume_fraction,
        penalty=penalty,
        filter_radius=filter_radius
    )

    # Run optimization with per-iteration progress
    history = {"compliance": [], "volume": [], "density_change": [], "iteration": []}

    for iteration in range(n_iterations):
        results = fem.solve(optimizer.density)
        compliance = float(results["compliance"])
        sensitivities = results["sensitivities"]

        density_new = optimizer.update_density(sensitivities)
        density_change = float(np.max(np.abs(density_new - optimizer.density)))
        optimizer.density = density_new

        volume = float(np.sum(optimizer.density) / optimizer.n_elem)

        history["compliance"].append(compliance)
        history["volume"].append(volume)
        history["density_change"].append(density_change)
        history["iteration"].append(iteration)

        emit({
            "type": "progress",
            "iteration": iteration + 1,
            "compliance": compliance,
            "volume": volume,
            "density_change": density_change
        }, progress_file)

    # Save convergence plot
    plot_path = os.path.join(output_dir, 'convergence.png')
    try:
        fig, axes = plt.subplots(1, 3, figsize=(16, 4))
        fig.patch.set_facecolor('#0f172a')
        for ax in axes:
            ax.set_facecolor('#1e293b')
            ax.tick_params(colors='#94a3b8')
            ax.xaxis.label.set_color('#94a3b8')
            ax.yaxis.label.set_color('#94a3b8')
            ax.title.set_color('#e2e8f0')
            for spine in ax.spines.values():
                spine.set_edgecolor('#334155')

        iters = history["iteration"]
        axes[0].semilogy(iters, history["compliance"], color='#06b6d4', linewidth=2, marker='o', markersize=3)
        axes[0].set_xlabel("Iteration")
        axes[0].set_ylabel("Compliance (log scale)")
        axes[0].set_title("Compliance Convergence")
        axes[0].grid(True, alpha=0.3, color='#334155')

        axes[1].plot(iters, history["volume"], color='#10b981', linewidth=2, marker='o', markersize=3, label="Actual")
        axes[1].axhline(volume_fraction, color='#f43f5e', linestyle='--', linewidth=2, label=f"Target ({volume_fraction:.2f})")
        axes[1].set_xlabel("Iteration")
        axes[1].set_ylabel("Volume Fraction")
        axes[1].set_title("Volume Constraint")
        axes[1].legend(labelcolor='#94a3b8', facecolor='#1e293b', edgecolor='#334155')
        axes[1].grid(True, alpha=0.3, color='#334155')

        axes[2].semilogy(iters, history["density_change"], color='#f59e0b', linewidth=2, marker='o', markersize=3)
        axes[2].set_xlabel("Iteration")
        axes[2].set_ylabel("Max Density Change (log)")
        axes[2].set_title("Convergence Indicator")
        axes[2].grid(True, alpha=0.3, color='#334155')

        plt.tight_layout()
        plt.savefig(plot_path, dpi=150, bbox_inches='tight', facecolor='#0f172a')
        plt.close(fig)
        emit({"type": "status", "message": f"Convergence plot saved to {plot_path}"}, progress_file)
    except Exception as e:
        emit({"type": "status", "message": f"Could not save plot: {e}"}, progress_file)

    # Final result
    final_density = optimizer.density.tolist()
    final_compliance = float(history["compliance"][-1])
    final_volume = float(history["volume"][-1])

    emit({
        "type": "result",
        "compliance": final_compliance,
        "volume": final_volume,
        "density": final_density,
        "nx": nx,
        "ny": ny,
        "nz": nz,
        "plot_path": plot_path,
        "history": history
    }, progress_file)


def main():
    if len(sys.argv) < 2:
        emit({"type": "error", "message": "Usage: optimize_cli.py <config_path>"})
        sys.exit(1)

    config_path = sys.argv[1]

    try:
        with open(config_path, 'r') as f:
            config = json.load(f)
    except Exception as e:
        emit({"type": "error", "message": f"Failed to read config: {e}"})
        sys.exit(1)

    output_dir = config.get('output_dir', '/tmp/hack3d_results/default')
    os.makedirs(output_dir, exist_ok=True)
    output_jsonl = os.path.join(output_dir, 'output.jsonl')

    try:
        with open(output_jsonl, 'w') as progress_file:
            run_optimization(config, progress_file)
    except Exception as e:
        err_msg = traceback.format_exc()
        error_obj = {"type": "error", "message": str(e), "traceback": err_msg}
        line = json.dumps(error_obj)
        print(line, flush=True)
        try:
            with open(output_jsonl, 'a') as f:
                f.write(line + '\n')
        except Exception:
            pass
        sys.exit(1)


if __name__ == '__main__':
    main()
