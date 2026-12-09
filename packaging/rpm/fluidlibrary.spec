# COPR (Fedora) and OBS (openSUSE) spec. Repackages the official release tarball.
Name:           fluidlibrary
Version:        @VERSION@
Release:        1%{?dist}
Summary:        Your ebook library and reader, private and offline
License:        Apache-2.0
URL:            https://github.com/Lin8x/FluidLibrary
Packager:       Lin8x <lin8x.github@gmail.com>
Source0:        https://github.com/Lin8x/FluidLibrary/releases/download/v%{version}/FluidLibrary-linux-%{_arch}.tar.gz
ExclusiveArch:  x86_64 aarch64
%if 0%{?suse_version}
Requires:       libwebkit2gtk-4_1-0
%else
Requires:       webkit2gtk4.1
%endif
%global debug_package %{nil}

%description
Read EPUB, PDF, comics (CBZ), FB2 and TXT books with highlights, notes, bookmarks, drawings, read-aloud and themes. Everything stays on your device, with optional end-to-end encrypted sync through your own server.

%prep
%setup -q -n FluidLibrary

%install
install -Dm755 fluidlibrary %{buildroot}%{_bindir}/fluidlibrary
install -Dm644 io.github.lin8x.fluidlibrary.desktop %{buildroot}%{_datadir}/applications/io.github.lin8x.fluidlibrary.desktop
install -Dm644 io.github.lin8x.fluidlibrary.metainfo.xml %{buildroot}%{_datadir}/metainfo/io.github.lin8x.fluidlibrary.metainfo.xml
install -Dm644 icon.png %{buildroot}%{_datadir}/icons/hicolor/256x256/apps/io.github.lin8x.fluidlibrary.png

%files
%license LICENSE
%{_bindir}/fluidlibrary
%{_datadir}/applications/io.github.lin8x.fluidlibrary.desktop
%{_datadir}/metainfo/io.github.lin8x.fluidlibrary.metainfo.xml
%{_datadir}/icons/hicolor/256x256/apps/io.github.lin8x.fluidlibrary.png

%changelog
* @RPMDATE@ Lin8x <lin8x.github@gmail.com> - @VERSION@-1
- See https://github.com/Lin8x/FluidLibrary/releases/tag/v@VERSION@
