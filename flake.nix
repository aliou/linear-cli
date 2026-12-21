{
  description = "linear-cli - CLI for Linear via GraphQL API";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    let
      version = "0.6.1";

      # Binary hashes for releases - update these after each release
      # Run: nix-prefetch-url --type sha256 <url>
      # Then: nix hash to-sri --type sha256 <hash>
      binaries = {
        "aarch64-darwin" = {
          url = "https://github.com/aliou/linear-cli/releases/download/v${version}/linear-darwin-arm64";
          hash = "sha256-cXFiroqP7gyZV/dj8OWJADZlZwDN9ARHZNI/tzBcvPw="; # darwin
        };
        "aarch64-linux" = {
          url = "https://github.com/aliou/linear-cli/releases/download/v${version}/linear-linux-arm64";
          hash = "sha256-JAZcq9HmOK6aU/1w8SYXaik4I9a9Yvxv24Hn+0AJ+ww="; # linux-arm64
        };
        "x86_64-linux" = {
          url = "https://github.com/aliou/linear-cli/releases/download/v${version}/linear-linux-x64";
          hash = "sha256-eiiGsjsi/zrmZXGrxKhw4YtHaeskowvXjMqpZC+CnuQ="; # linux-x64
        };
      };

      # Build from source for development
      buildFromSource = pkgs: pkgs.stdenv.mkDerivation {
        pname = "linear-cli";
        inherit version;

        src = ./.;

        nativeBuildInputs = [
          pkgs.nodejs
          pkgs.pnpm
          pkgs.pnpmConfigHook
          pkgs.makeWrapper
        ];

        pnpmDeps = pkgs.fetchPnpmDeps {
          inherit (pkgs) stdenv;
          pname = "linear-cli";
          version = version;
          src = ./.;
          fetcherVersion = 3;
          hash = "sha256-VI28eyBNYqIUmpuctAoGZ5vkcNCwPNC98Y3zQXx4BMQ=";
        };

        buildPhase = ''
          pnpm --filter linear-cli exec tsdown --no-exe
        '';

        installPhase = ''
          mkdir -p $out/lib/linear-cli
          cp -r packages/linear-cli/dist $out/lib/linear-cli/
          cp -r packages/linear-cli/schemas $out/lib/linear-cli/
          cp packages/linear-cli/SKILL.md $out/lib/linear-cli/


          mkdir -p $out/bin
          cat > $out/bin/linear << 'EOF'
          #!/usr/bin/env bash
          exec ${pkgs.nodejs}/bin/node $out/lib/linear-cli/dist/index.js "$@"
          EOF
          chmod +x $out/bin/linear

          substituteInPlace $out/bin/linear --replace '$out' "$out"
        '';

        meta = with pkgs.lib; {
          description = "CLI for Linear via GraphQL API";
          homepage = "https://github.com/aliou/linear-cli";
          license = licenses.mit;
          platforms = platforms.all;
          mainProgram = "linear";
        };
      };

      # Fetch prebuilt binary from release
      fetchBinary = pkgs: system:
        let
          binary = binaries.${system} or (throw "Unsupported system: ${system}");
        in
        pkgs.stdenv.mkDerivation {
          pname = "linear-cli";
          inherit version;

          src = pkgs.fetchurl {
            url = binary.url;
            hash = binary.hash;
          };

          dontUnpack = true;
          dontStrip = true;

          installPhase = ''
            mkdir -p $out/bin
            cp $src $out/bin/linear
            chmod +x $out/bin/linear
          '';

          meta = with pkgs.lib; {
            description = "CLI for Linear via GraphQL API";
            homepage = "https://github.com/aliou/linear-cli";
            license = licenses.mit;
            platforms = [ "aarch64-darwin" "aarch64-linux" "x86_64-linux" ];
            mainProgram = "linear";
          };
        };
    in
    flake-utils.lib.eachSystem [ "aarch64-darwin" "aarch64-linux" "x86_64-linux" ] (system:
      let
        pkgs = nixpkgs.legacyPackages.${system};
        linear-cli = buildFromSource pkgs;
      in
      {

        packages = {
          default = linear-cli;
          linear-cli = linear-cli;
          linear-cli-binary = fetchBinary pkgs system;
        };

        apps.default = {
          type = "app";
          program = "${linear-cli}/bin/linear";
        };

        devShells.default = pkgs.mkShell {
          buildInputs = [ pkgs.nodejs pkgs.pnpm ];
        };
      }
    );
}
