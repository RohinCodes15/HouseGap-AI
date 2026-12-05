import pandas as pd
import pytest

from ml.model_baseline import development_panels, load_development


def development():
    return pd.DataFrame({
        "event_id": ["a", "b", "c", "d"], "project_group_id": ["a", "b", "c", "d"],
        "county": ["Alameda"] * 4, "partition": ["train", "train", "validation", "validation"],
        "ENT_APPROVE_DT1": ["2021-01-01"] * 2 + ["2022-01-01"] * 2,
        "label_status": ["linked", "no_link"] * 2,
    })


def test_valid_development_panels():
    train, validation = development_panels(development())
    assert list(train.index) == ["a", "b"]
    assert list(validation.index) == ["c", "d"]


@pytest.mark.parametrize("column,value,error", [
    ("partition", "temporal_test", "Only training"),
    ("county", "Santa Clara County", "Santa Clara"),
    ("ENT_APPROVE_DT1", "2023-01-01", "split years"),
    ("project_group_id", "c", "overlap"),
    ("label_status", "unresolved", "Unresolved"),
])
def test_contaminated_development_rejected(column, value, error):
    rows = development()
    rows.loc[0, column] = value
    with pytest.raises(ValueError, match=error):
        development_panels(rows)


def test_no_go_is_rejected_before_reading_rows(tmp_path):
    receipt = tmp_path / "receipt.json"
    receipt.write_text('{"decision":"NO-GO"}')
    with pytest.raises(ValueError, match="before reading rows"):
        load_development(tmp_path / "absent.parquet", receipt)


def test_hash_mismatch_is_rejected_before_decoding(tmp_path):
    receipt = tmp_path / "receipt.json"
    receipt.write_text('{"decision":"GO","development_sha256":"bad"}')
    payload = tmp_path / "development.parquet"
    payload.write_bytes(b"invalid parquet")
    with pytest.raises(ValueError, match="hash"):
        load_development(payload, receipt)
