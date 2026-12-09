{
  description = "FluidLibrary: your ebook library and reader, private and offline";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { self, nixpkgs }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" ];
      forAll = f: nixpkgs.lib.genAttrs systems (system: f nixpkgs.legacyPackages.${system});
      # Filled in by scripts/render-manifests.sh on every release.
      release = builtins.fromJSON (builtins.readFile ./packaging/nix/release.json);
    in
    {
      packages = forAll (pkgs:
        let
          arch = if pkgs.stdenv.hostPlatform.isAarch64 then "aarch64" else "x86_64";
          desktop = pkgs.appimageTools.wrapType2 {
            pname = "fluidlibrary";
            inherit (release) version;
            src = pkgs.fetchurl {
              url = "https://github.com/Lin8x/FluidLibrary/releases/download/v${release.version}/FluidLibrary-linux-${arch}.AppImage";
              sha256 = release.appimage.${arch};
            };
            extraInstallCommands = ''
              install -Dm644 ${./packaging/linux/io.github.lin8x.fluidlibrary.desktop} $out/share/applications/io.github.lin8x.fluidlibrary.desktop
              install -Dm644 ${./apps/desktop/src-tauri/icons/128x128 + "@2x.png"} $out/share/icons/hicolor/256x256/apps/io.github.lin8x.fluidlibrary.png
            '';
            meta = with pkgs.lib; {
              description = "Your ebook library and reader, private and offline";
              homepage = "https://github.com/Lin8x/FluidLibrary";
              license = licenses.asl20;
              mainProgram = "fluidlibrary";
              platforms = systems;
            };
          };
          # The sync server builds from source.
          server = pkgs.rustPlatform.buildRustPackage {
            pname = "fluidlibrary-server";
            version = (builtins.fromTOML (builtins.readFile ./Cargo.toml)).workspace.package.version;
            src = ./.;
            cargoLock.lockFile = ./Cargo.lock;
            cargoBuildFlags = [ "-p" "fluidlibrary-server" ];
            cargoTestFlags = [ "-p" "fluidlibrary-server" ];
            meta = with pkgs.lib; {
              description = "FluidLibrary end-to-end encrypted sync server";
              license = licenses.asl20;
              mainProgram = "fluidlibrary-server";
            };
          };
        in
        { default = desktop; fluidlibrary = desktop; fluidlibrary-server = server; });

      nixosModules.server = { config, lib, pkgs, ... }:
        let cfg = config.services.fluidlibrary; in
        {
          options.services.fluidlibrary = {
            enable = lib.mkEnableOption "FluidLibrary sync server";
            port = lib.mkOption { type = lib.types.port; default = 8080; };
            environment = lib.mkOption { type = lib.types.attrsOf lib.types.str; default = { }; description = "Extra FL_* settings (see docs/self-hosting.md)."; };
          };
          config = lib.mkIf cfg.enable {
            systemd.services.fluidlibrary = {
              wantedBy = [ "multi-user.target" ];
              after = [ "network-online.target" ];
              environment = { FL_PORT = toString cfg.port; FL_DATA_DIR = "/var/lib/fluidlibrary"; FL_WEB_DIR = ""; } // cfg.environment;
              serviceConfig = {
                ExecStart = "${self.packages.${pkgs.system}.fluidlibrary-server}/bin/fluidlibrary-server";
                DynamicUser = true;
                StateDirectory = "fluidlibrary";
                NoNewPrivileges = true;
                ProtectSystem = "strict";
                ProtectHome = true;
                PrivateTmp = true;
                Restart = "on-failure";
              };
            };
          };
        };

      devShells = forAll (pkgs: {
        default = pkgs.mkShell {
          packages = with pkgs; [ rustup nodejs_22 pkg-config webkitgtk_4_1 gtk3 librsvg openssl wasm-bindgen-cli git-cliff ];
        };
      });
    };
}
