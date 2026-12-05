import json
import sys

import pytest

from ml.model_random_forest import configurations, main, rank


def test_bounded_grid_has_matched_weighting_pairs():
    grid = list(configurations())
    assert len(grid) == 8
    for unweighted, weighted in zip(grid[::2], grid[1::2]):
        assert unweighted["class_weight"] is None
        assert weighted == unweighted | {"class_weight": "balanced"}
        assert weighted["random_state"] == 42 and weighted["n_jobs"] == 1


def test_selection_uses_ap_brier_and_stable_order():
    trials = [{"index": i, "metrics": {"pr_auc": ap, "brier_score": brier}}
              for i, (ap, brier) in enumerate([(0.4, 0.1), (0.7, 0.3), (0.7, 0.2), (0.7, 0.2)])]
    assert min(trials, key=rank)["index"] == 2


def test_no_go_blocks_before_reading_rows_or_creating_artifacts(tmp_path, monkeypatch):
    receipt = tmp_path / "release.json"
    receipt.write_text(json.dumps({"decision": "NO-GO"}))
    output = tmp_path / "forest"
    monkeypatch.setattr(sys, "argv", ["forest", str(tmp_path / "absent.parquet"), str(receipt), str(output)])
    with pytest.raises(ValueError, match="before reading rows"):
        main()
    assert not output.exists()
