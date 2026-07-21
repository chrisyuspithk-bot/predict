import numpy as np
import pandas as pd
import pywt
from scipy.ndimage import gaussian_filter1d

from config import (
    TORTUOSITY_WINDOW, WAVELET, WAVELET_LEVEL, GAUSSIAN_SIGMA,
)


def compute_spatial_derivatives_and_tortuosity(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df['dMD'] = df['MD'].diff().fillna(1.0)
    df['dX'] = df['X'].diff().fillna(0.0)
    df['dY'] = df['Y'].diff().fillna(0.0)
    df['dZ'] = df['Z'].diff().fillna(0.0)

    df['Azimuth'] = np.degrees(np.arctan2(df['dX'], df['dY'])) % 360
    safe_dMD = df['dMD'].replace(0, 1e-5)
    df['Inclination'] = np.degrees(np.arccos(np.clip(df['dZ'] / safe_dMD, -1.0, 1.0)))

    df['Azimuth_Sin'] = np.sin(np.radians(df['Azimuth']))
    df['Azimuth_Cos'] = np.cos(np.radians(df['Azimuth']))

    df['Delta_Inc'] = df['Inclination'].diff().abs().fillna(0.0)
    df['Delta_Azi'] = df['Azimuth'].diff().abs().fillna(0.0)

    df['T_incline'] = df['Delta_Inc'].rolling(window=TORTUOSITY_WINDOW, min_periods=1).sum()
    df['T_azimuth'] = df['Delta_Azi'].rolling(window=TORTUOSITY_WINDOW, min_periods=1).sum()
    df['TQG_Q3D'] = np.sqrt(df['T_incline']**2 + df['T_azimuth']**2)

    df['is_lateral'] = (df['Inclination'] > 80).astype(int)

    lateral_mask = df['is_lateral'] == 1
    if lateral_mask.sum() > 10:
        df['Z_local_mean_centered'] = df['Z'] - df.loc[lateral_mask, 'Z'].mean()
    else:
        df['Z_local_mean_centered'] = df['Z'] - df['Z'].mean()

    return df


def engineer_sequence_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    gr_signal = df['GR'].interpolate(method='linear').bfill().ffill().values.copy()

    df['GR_smoothed'] = gaussian_filter1d(gr_signal, sigma=GAUSSIAN_SIGMA)
    df['GR_gradient'] = np.gradient(df['GR_smoothed'])

    coeffs = pywt.wavedec(gr_signal, WAVELET, level=WAVELET_LEVEL)
    coeffs_approx_only = [coeffs[0]] + [np.zeros_like(c) for c in coeffs[1:]]
    gr_approx = pywt.waverec(coeffs_approx_only, WAVELET)

    n = len(gr_signal)
    if len(gr_approx) > n:
        gr_approx = gr_approx[:n]
    elif len(gr_approx) < n:
        gr_approx = np.pad(gr_approx, (0, n - len(gr_approx)), 'edge')
    df['GR_DWT_Approx'] = gr_approx

    df['GR_rolling_mean_10'] = df['GR'].rolling(window=10, min_periods=1).mean()
    df['GR_rolling_std_10'] = df['GR'].rolling(window=10, min_periods=1).std().fillna(0)

    return df


def engineer_tvt_anchor_features(df: pd.DataFrame) -> pd.DataFrame:
    """Add last-known-TVT anchor features for bridging the eval zone."""
    df = df.copy()

    # Find last known TVT (last non-NaN in TVT_input)
    known_mask = ~df['TVT_input'].isna()
    if known_mask.any():
        last_known_idx = known_mask[known_mask].index[-1]
        last_tvt = df.loc[last_known_idx, 'TVT_input']
        last_z = df.loc[last_known_idx, 'Z']
        last_md = df.loc[last_known_idx, 'MD']
    else:
        last_tvt = df['TVT'].iloc[0] if 'TVT' in df.columns else 0
        last_z = df['Z'].iloc[0]
        last_md = df['MD'].iloc[0]

    df['TVT_last_known'] = last_tvt
    df['Z_diff_from_last'] = df['Z'] - last_z
    df['MD_from_last'] = df['MD'] - last_md

    # Rolling TVT trend from training zone (last 20 known points)
    if known_mask.sum() >= 20:
        last_known_tvts = df.loc[known_mask, 'TVT_input'].values[-20:]
        df['TVT_trend'] = np.polyfit(np.arange(20), last_known_tvts, 1)[0]
    else:
        df['TVT_trend'] = 0.0

    return df


def engineer_all_features(horizontal_df: pd.DataFrame, typewell_df: pd.DataFrame) -> pd.DataFrame:
    """Engineer all features for a horizontal well."""
    df = compute_spatial_derivatives_and_tortuosity(horizontal_df)
    df = engineer_sequence_features(df)
    df = engineer_tvt_anchor_features(df)
    return df
