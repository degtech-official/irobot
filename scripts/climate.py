"""Pack World Bank CCKP ERA5 1991–2020 monthly normals. Requires numpy, netCDF4."""
from pathlib import Path
from struct import pack
import gzip
import sys
import numpy as np
from netCDF4 import Dataset

SOURCE = "https://wbg-cckp.s3.us-west-2.amazonaws.com/data/era5-x0.25/{var}/era5-x0.25-historical/climatology-{var}-monthly-mean_era5-x0.25_era5-x0.25-historical_climatology_mean_1991-2020.nc"
# Pass the downloaded tas and pr files in that order. No network dependency at runtime.
def read(path, field, unit):
    with Dataset(path) as db:
        data = db[f'climatology-{field}-monthly-mean']
        assert data.units == unit and data.shape == (12, 721, 1440)
        assert np.allclose(db['lat'][:], np.arange(-90, 90.01, .25))
        assert np.allclose(db['lon'][:], np.arange(-180, 180, .25))
        return data[:].filled(np.nan)

tas, pr = read(sys.argv[1], 'tas', 'degC'), read(sys.argv[2], 'pr', 'mm')
assert np.max(np.abs(tas)) < 100 and np.min(pr) >= 0
temp = np.rint(tas).astype('i1')
wet = np.digitize(pr, [12, 35, 85, 155]).astype('u1')
# 17 bands from -85° to 85°. One shared latitude row for bilinear sampling.
bands = []
for i in range(20, 700, 40):
    block = temp[:, i:i+41].tobytes() + wet[:, i:i+41].tobytes()
    bands.append(gzip.compress(block, compresslevel=8, mtime=0))
offsets = np.cumsum([4 * (len(bands) + 1), *map(len, bands)])
target = Path(__file__).resolve().parents[1] / 'site/atlas/climate.bin'
target.write_bytes(pack('<18I', *offsets) + b''.join(bands))
print(target.name, target.stat().st_size)

# A small uncompressed backup for browsers without the gzip stream API.
backup = target.with_name('climate-low.bin')
backup.write_bytes(temp[:, 20:701:20, ::20].tobytes() + wet[:, 20:701:20, ::20].tobytes())
print(backup.name, backup.stat().st_size)
