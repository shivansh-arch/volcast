from volcast.diary import judge


def test_judge():
    assert judge(2.8, 1.4) == "hit"
    assert judge(2.8, -3.5) == "miss"  # a big fall is a miss too
