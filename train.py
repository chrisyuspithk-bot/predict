import os
import pickle
import numpy as np
import pandas as pd

from config import TRAIN_DIR, TEST_DIR, OUTPUT_DIR, FEATURE_COLS
from features import engineer_all_features
from models import compute_viterbi_predictions, train_with_groupkfold


def load_well(well_hash: str, data_dir: str):
    hw_path = os.path.join(data_dir, f"{well_hash}__horizontal_well.csv")
    tw_path = os.path.join(data_dir, f"{well_hash}__typewell.csv")
    hw = pd.read_csv(hw_path)
    tw = pd.read_csv(tw_path)
    return hw, tw


def get_train_well_hashes():
    """Get training well hashes, excluding the 3 test wells."""
    test_hashes = set(
        f.split('__')[0]
        for f in os.listdir(TEST_DIR)
        if '__horizontal_well.csv' in f
    )
    all_hashes = set(
        f.split('__')[0]
        for f in os.listdir(TRAIN_DIR)
        if '__horizontal_well.csv' in f
    )
    return sorted(all_hashes - test_hashes)


def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    train_hashes = get_train_well_hashes()
    print(f"Training on {len(train_hashes)} wells")

    print("\n=== Phase 1: Feature Engineering ===")
    well_data_list = []
    for i, wh in enumerate(train_hashes):
        hw, tw = load_well(wh, TRAIN_DIR)
        hw = engineer_all_features(hw, tw)

        # Compute Viterbi DP baseline for the FULL well (target-free, uses only GR)
        dp_preds = compute_viterbi_predictions(hw, tw)
        hw['DP_Baseline'] = dp_preds

        # Use ALL rows for training (we have ground truth TVT for all)
        # The features use TVT_input for anchor computation, which is correct
        # for both zones during inference
        target = hw['TVT'].values

        well_data_list.append({
            'well': wh,
            'features': hw,
            'target': target,
        })

        if (i + 1) % 100 == 0:
            print(f"  Processed {i + 1}/{len(train_hashes)} wells")

    print("\n=== Phase 2: Training LightGBM Models (GroupKFold) ===")
    models_per_fold = train_with_groupkfold(well_data_list)

    print("\n=== Phase 3: Saving Models ===")
    with open(os.path.join(OUTPUT_DIR, 'models.pkl'), 'wb') as f:
        pickle.dump(models_per_fold, f)

    # Save feature importance
    all_importances = []
    for fold_models in models_per_fold:
        imp = fold_models[0.5].feature_importances_
        all_importances.append(imp)
    avg_imp = np.mean(all_importances, axis=0)

    # Update feature cols to include DP features
    extended_cols = FEATURE_COLS + ['DP_Baseline']
    for name, imp in sorted(zip(extended_cols, avg_imp), key=lambda x: -x[1]):
        print(f"  {name}: {imp:.4f}")

    print("\nTraining complete!")


if __name__ == '__main__':
    main()
