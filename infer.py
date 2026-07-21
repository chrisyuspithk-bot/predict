import os
import pickle
import numpy as np
import pandas as pd

from config import SUBMISSION_PATH, OUTPUT_DIR, FEATURE_COLS
from features import engineer_all_features
from models import compute_viterbi_predictions, MODEL_FEATURE_COLS
from ensemble import ensemble_predict


def main():
    with open(os.path.join(OUTPUT_DIR, 'models.pkl'), 'rb') as f:
        models_per_fold = pickle.load(f)

    # Test wells come from the sample_submission
    sub = pd.read_csv(SUBMISSION_PATH)
    sub['well'] = sub['id'].str.extract(r'^([a-f0-9]+)_')
    sub['row_idx'] = sub['id'].str.extract(r'_(\d+)$').astype(int)
    test_hashes = sorted(sub['well'].unique())
    print(f"Inference on {len(test_hashes)} test wells: {test_hashes}")

    all_predictions = []

    for wh in test_hashes:
        print(f"\nProcessing well {wh}...")

        # Load from train dir (test wells are in train dir too, with full features)
        hw = pd.read_csv(f"data/train/{wh}__horizontal_well.csv")
        tw = pd.read_csv(f"data/train/{wh}__typewell.csv")

        # Add row index for alignment
        hw['row_idx'] = range(len(hw))
        hw = engineer_all_features(hw, tw)

        # Compute Viterbi DP baseline for the full well
        dp_preds_full = compute_viterbi_predictions(hw, tw)
        hw['DP_Baseline'] = dp_preds_full

        # Get eval zone (where TVT_input is NaN)
        eval_mask = hw['TVT_input'].isna()
        eval_rows = hw[eval_mask].copy()
        print(f"  Eval zone: {len(eval_rows)} rows")

        # Build feature matrix matching training feature order
        X_eval_full = np.column_stack([
            eval_rows[col].values if col in eval_rows.columns else
            eval_rows['DP_Baseline'].values
            for col in MODEL_FEATURE_COLS
        ])

        final_tvt, lgbm_p50, lgbm_p10, lgbm_p90, weights = ensemble_predict(
            models_per_fold, eval_rows['DP_Baseline'].values, X_eval_full
        )

        # Store predictions
        for i, (_, row) in enumerate(eval_rows.iterrows()):
            all_predictions.append({
                'id': f"{wh}_{int(row['row_idx'])}",
                'tvt': final_tvt[i],
            })

    # Create submission
    pred_df = pd.DataFrame(all_predictions)
    sub = sub.drop(columns=['tvt', 'well', 'row_idx'], errors='ignore')
    sub = sub.merge(pred_df, on='id', how='left')

    # Fill any missing
    sub['tvt'] = sub['tvt'].ffill().bfill()

    out_path = os.path.join(OUTPUT_DIR, 'submission.csv')
    sub[['id', 'tvt']].to_csv(out_path, index=False)
    print(f"\nSubmission saved to {out_path}")
    print(f"Rows: {len(sub)}, TVT range: [{sub['tvt'].min():.2f}, {sub['tvt'].max():.2f}]")


if __name__ == '__main__':
    main()
