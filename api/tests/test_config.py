from config import _origins


def test_origins_drops_wildcard_because_cookies_are_used():
    assert _origins("http://a.com,*,http://b.com") == ["http://a.com", "http://b.com"]
    assert _origins("*") == []
    assert _origins("http://a.com, ,http://a.com") == ["http://a.com", "http://a.com"]
