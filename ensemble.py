import numpy as np

from config import (
    ENSEMBLE_MAX_INTERVAL, ENSEMBLE_BASE_WEIGHT_LGBM, ENSEMBLE_MIN_WEIGHT_LGBM,
)


def uncertainty_weighted_ensemble(dp_predictions, lgbm_p10, lgbm_p50, lgbm_p90,
                                  max_interval=ENSEMBLE_MAX_INTERVAL):
    pi_width = lgbm_p90 - lgbm_p10
    uncertainty_ratio = np.clip(pi_width / max_interval, 0, 1)

    w_lgbm = ENSEMBLE_BASE_WEIGHT_LGBM - (uncertainty_ratio *
                 (ENSEMBLE_BASE_WEIGHT_LGBM - ENSEMBLE_MIN_WEIGHT_LGBM))
    w_dp = 1.0 - w_lgbm

    final_predictions = (w_dp * dp_predictions) + (w_lgbm * lgbm_p50)
    return final_predictions, w_lgbm


def ensemble_predict(models_per_fold, dp_preds, X):
    n_folds = len(models_per_fold)

    lgbm_p10s = np.column_stack([
        models_per_fold[i][0.1].predict(X) for i in range(n_folds)
    ])
    lgbm_p50s = np.column_stack([
        models_per_fold[i][0.5].predict(X) for i in range(n_folds)
    ])
    lgbm_p90s = np.column_stack([
        models_per_fold[i][0.9].predict(X) for i in range(n_folds)
    ])

    lgbm_p10 = lgbm_p10s.mean(axis=1)
    lgbm_p50 = lgbm_p50s.mean(axis=1)
    lgbm_p90 = lgbm_p90s.mean(axis=1)

    final_tvt, weights = uncertainty_weighted_ensemble(dp_preds, lgbm_p10, lgbm_p50, lgbm_p90)
    return final_tvt, lgbm_p50, lgbm_p10, lgbm_p90, weights
