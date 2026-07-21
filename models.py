import numpy as np
from numba import njit
from lightgbm import LGBMRegressor
import lightgbm as lgb
from sklearn.model_selection import GroupKFold

from config import (
    VITERBI_SIGMA, VITERBI_MU, VITERBI_SEARCH_RADIUS,
    LGBM_PARAMS, N_SPLITS, RANDOM_STATE, FEATURE_COLS,
)

# Extended feature set including DP baseline (NO DP_Residual - it's leaky)
MODEL_FEATURE_COLS = FEATURE_COLS + ['DP_Baseline']


@njit
def viterbi_dynamic_warping(lateral_gr, typewell_gr, typewell_tvt,
                            sigma=VITERBI_SIGMA, mu=VITERBI_MU):
    n_lat = len(lateral_gr)
    n_tw = len(typewell_gr)

    cost = np.full((n_lat, n_tw), np.inf)
    traceback = np.zeros((n_lat, n_tw), dtype=np.int32)

    for j in range(n_tw):
        cost[0, j] = ((lateral_gr[0] - typewell_gr[j]) ** 2) / sigma if not np.isnan(lateral_gr[0]) else 0.0

    search_radius = VITERBI_SEARCH_RADIUS
    for i in range(1, n_lat):
        gr_obs = lateral_gr[i]
        for j in range(n_tw):
            match_cost = 0.0 if np.isnan(gr_obs) else ((gr_obs - typewell_gr[j]) ** 2) / sigma

            best_prev_cost = np.inf
            best_prev_idx = -1
            start_k = max(0, j - search_radius)
            end_k = min(n_tw, j + search_radius + 1)

            for k in range(start_k, end_k):
                smoothness_penalty = mu * abs(j - k)
                total_cost = cost[i - 1, k] + match_cost + smoothness_penalty
                if total_cost < best_prev_cost:
                    best_prev_cost = total_cost
                    best_prev_idx = k

            cost[i, j] = best_prev_cost
            traceback[i, j] = best_prev_idx

    optimal_path = np.zeros(n_lat, dtype=np.int32)
    optimal_path[-1] = np.argmin(cost[-1, :])
    for i in range(n_lat - 2, -1, -1):
        optimal_path[i] = traceback[i + 1, optimal_path[i + 1]]

    predicted_tvt = np.array([typewell_tvt[idx] for idx in optimal_path])
    return predicted_tvt


def compute_viterbi_predictions(horizontal_df, typewell_df):
    h_gr = horizontal_df['GR_smoothed'].bfill().ffill().values
    tw_gr = typewell_df['GR'].bfill().ffill().values
    tw_tvt = typewell_df['TVT'].values
    return viterbi_dynamic_warping(h_gr, tw_gr, tw_tvt)


def train_lgbm_models(X_train, y_train, X_val, y_val):
    quantiles = [0.1, 0.5, 0.9]
    models = {}

    for q in quantiles:
        model = LGBMRegressor(objective='quantile', alpha=q, **LGBM_PARAMS)
        model.fit(
            X_train, y_train,
            eval_set=[(X_val, y_val)],
            callbacks=[lgb.early_stopping(stopping_rounds=30, verbose=False)]
        )
        models[q] = model

    return models


def train_with_groupkfold(well_data_list):
    """
    well_data_list: list of dicts with keys:
        'well': well hash
        'features': DataFrame with FEATURE_COLS
        'target': array of TVT values
    Trains LGBM models using GroupKFold on wells.
    """
    X_all = np.concatenate([d['features'][MODEL_FEATURE_COLS].values for d in well_data_list])
    y_all = np.concatenate([d['target'] for d in well_data_list])
    groups = np.concatenate([
        np.full(len(d['features']), i) for i, d in enumerate(well_data_list)
    ])

    gkf = GroupKFold(n_splits=N_SPLITS)
    models_per_fold = []

    for fold_idx, (train_idx, val_idx) in enumerate(gkf.split(X_all, y_all, groups)):
        X_tr, y_tr = X_all[train_idx], y_all[train_idx]
        X_v, y_v = X_all[val_idx], y_all[val_idx]

        fold_models = train_lgbm_models(X_tr, y_tr, X_v, y_v)
        models_per_fold.append(fold_models)

        val_pred = fold_models[0.5].predict(X_v)
        rmse = np.sqrt(np.mean((y_v - val_pred) ** 2))
        print(f"  Fold {fold_idx + 1}/{N_SPLITS} - Val RMSE: {rmse:.3f}")

    return models_per_fold
