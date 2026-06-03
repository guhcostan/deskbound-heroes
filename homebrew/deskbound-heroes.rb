class DeskboundHeroes < Formula
  desc "Open source compact idle RPG macOS desktop companion"
  homepage "https://github.com/guhcostan/deskbound-heroes"
  version "0.2.0"
  license "MIT"

  depends_on :macos

  # Replace with a release URL after publishing GitHub Release artifacts.
  url "https://github.com/guhcostan/deskbound-heroes/archive/refs/heads/main.zip"
  sha256 :no_check

  def install
    odie "Install from a signed GitHub Release .app — see docs/BUILD_MACOS.md"
  end

  test do
    system "#{bin}/true"
  end
end
