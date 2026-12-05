import sys

import pytest

from ml.model_lightgbm import PATIENCE, configurations, main


def test_grid_is_bounded_seeded_and_regularized():
    configs = list(configurations())
    assert len(configs) == len({tuple(sorted(c.items())) for c in configs}) == 8
    for c in configs:
        assert 0 < PATIENCE < c["n_estimators"] == 400
        assert c["num_leaves"] <= 2 ** c["max_depth"]
        assert c["reg_alpha"] > 0 and c["reg_lambda"] > 0 and c["min_child_samples"] >= 20
        assert c["deterministic"] and c["n_jobs"] == 1 and c["random_state"] == 42
        assert c["metric"] == "binary_logloss"


def test_no_go_blocks_before_any_row_read(tmp_path, monkeypatch):
    receipt = tmp_path / "receipt.json"
    receipt.write_text('{"decision":"NO-GO"}')
    output = tmp_path / "output"
    monkeypatch.setattr(sys, "argv", ["lightgbm", str(tmp_path / "missing.parquet"), str(receipt), str(output)])
    with pytest.raises(ValueError, match="before reading rows"):
        main()
    assert not output.exists()
