import os

DATA_DIR = "/workspace/project/data"
TRAIN_DIR = os.path.join(DATA_DIR, "train")
TEST_DIR = os.path.join(DATA_DIR, "test")
SUBMISSION_PATH = os.path.join(DATA_DIR, "sample_submission.csv")
OUTPUT_DIR = "/workspace/project/output"

N_SPLITS = 5
RANDOM_STATE = 42

LGBM_PARAMS = {
    'n_estimators': 500,
    'learning_rate': 0.03,
    'num_leaves': 63,
    'subsample': 0.8,
    'colsample_bytree': 0.8,
    'random_state': RANDOM_STATE,
    'verbosity': -1,
    'n_jobs': -1,
}

TORTUOSITY_WINDOW = 10
WAVELET = 'db4'
WAVELET_LEVEL = 2
GAUSSIAN_SIGMA = 2.0

VITERBI_SIGMA = 10.0
VITERBI_MU = 0.5
VITERBI_SEARCH_RADIUS = 5

ENSEMBLE_MAX_INTERVAL = 50.0
ENSEMBLE_BASE_WEIGHT_LGBM = 0.85
ENSEMBLE_MIN_WEIGHT_LGBM = 0.3

FEATURE_COLS = [
    'Z_local_mean_centered',
    'Azimuth_Sin', 'Azimuth_Cos',
    'Inclination', 'Delta_Inc', 'Delta_Azi',
    'T_incline', 'T_azimuth', 'TQG_Q3D',
    'GR_smoothed', 'GR_gradient',
    'GR_DWT_Approx',
    'GR_rolling_mean_10', 'GR_rolling_std_10',
    'dZ', 'dMD',
    'TVT_last_known', 'Z_diff_from_last', 'MD_from_last', 'TVT_trend',
]
