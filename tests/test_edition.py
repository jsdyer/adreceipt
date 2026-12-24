import json, sys, unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import import_data as archive


class Editions(unittest.TestCase):
    def test_reproduce(self):
        blobs = archive.read_inputs(False)
        for name, data in archive.generate(blobs).items():
            self.assertEqual((archive.ROOT / "web" / name).read_text(), data)
        with self.assertRaises(ValueError):
            archive.authenticate(blobs[0][:-1], archive.CONFIG["sources"][0])

    def test_more_presets(self):
        values = archive.CONFIG["presets"]
        values.append(["One more", values[-1][1]])
        self.addCleanup(values.pop)
        data = archive.generate(archive.read_inputs(False))
        self.assertEqual(json.loads(data["series.json"])["presets"][-1][0], "One more")
