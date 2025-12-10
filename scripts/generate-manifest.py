#!/usr/bin/env python3
"""
StarNet Update Manifest Generator
Generates signed update manifests for the auto-update system
"""

import argparse
import hashlib
import json
import os
from datetime import datetime
from pathlib import Path


def calculate_sha256(filepath: str) -> str:
    """Calculate SHA-256 hash of a file"""
    sha256_hash = hashlib.sha256()
    with open(filepath, "rb") as f:
        for chunk in iter(lambda: f.read(4096), b""):
            sha256_hash.update(chunk)
    return sha256_hash.hexdigest()


def get_file_size(filepath: str) -> int:
    """Get file size in bytes"""
    return os.path.getsize(filepath)


def generate_manifest(version: str, artifacts_dir: str, output: str) -> dict:
    """Generate update manifest from artifacts directory"""
    manifest = {
        "version": version,
        "released_at": datetime.utcnow().isoformat() + "Z",
        "minimum_client_version": "0.1.0",
        "files": [],
        "changelog_url": f"https://starnet.network/changelog/{version}",
        "signature_algorithm": "ECDSA-P256-SHA256",
    }
    
    artifacts_path = Path(artifacts_dir)
    
    for platform_dir in artifacts_path.iterdir():
        if not platform_dir.is_dir():
            continue
        
        platform_name = platform_dir.name
        
        for file_path in platform_dir.rglob("*"):
            if file_path.is_file() and not file_path.name.endswith(".sig"):
                rel_path = file_path.relative_to(artifacts_path)
                
                file_info = {
                    "path": str(rel_path),
                    "platform": platform_name,
                    "size": get_file_size(str(file_path)),
                    "sha256": calculate_sha256(str(file_path)),
                    "download_url": f"https://releases.starnet.network/{version}/{rel_path}",
                }
                
                manifest["files"].append(file_info)
    
    # Write manifest
    with open(output, "w") as f:
        json.dump(manifest, f, indent=2)
    
    print(f"Generated manifest: {output}")
    print(f"  Version: {version}")
    print(f"  Files: {len(manifest['files'])}")
    
    return manifest


def main():
    parser = argparse.ArgumentParser(description="Generate StarNet update manifest")
    parser.add_argument("--version", required=True, help="Release version")
    parser.add_argument("--artifacts", required=True, help="Artifacts directory")
    parser.add_argument("--output", default="manifest.json", help="Output file")
    
    args = parser.parse_args()
    
    generate_manifest(args.version, args.artifacts, args.output)


if __name__ == "__main__":
    main()
