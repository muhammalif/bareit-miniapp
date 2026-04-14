// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/utils/Strings.sol";
import "@openzeppelin/contracts/utils/Base64.sol";

contract BareItCoward is ERC721 {
    using Strings for uint256;
    uint256 private _nextTokenId;

    error AlreadyMinted();

    constructor() ERC721("BareIt Coward", "COWARD") {}

    function mint() public {
        if (balanceOf(msg.sender) > 0) revert AlreadyMinted();
        uint256 tokenId = _nextTokenId++;
        _safeMint(msg.sender, tokenId);
    }

    function generateSVG() internal pure returns (string memory) {
        return string(
            abi.encodePacked(
                "<svg xmlns='http://www.w3.org/2000/svg' preserveAspectRatio='xMinYMin meet' viewBox='0 0 350 350'>",
                "<style>.base { fill: #ff7800; font-family: sans-serif; font-size: 24px; font-weight: bold; text-anchor: middle; }</style>",
                "<rect width='100%' height='100%' fill='#1a1513' rx='20' />",
                "<circle cx='175' cy='175' r='120' fill='none' stroke='#ff7800' stroke-width='4' stroke-dasharray='10,10' />",
                unicode"<text x='175' y='160' class='base' font-size='40px'>🐔</text>",
                "<text x='175' y='200' class='base'>CERTIFIED</text>",
                "<text x='175' y='230' class='base'>COWARD</text>",
                "</svg>"
            )
        );
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);

        string memory svg = generateSVG();
        
        string memory json = Base64.encode(
            bytes(
                string(
                    abi.encodePacked(
                        '{"name": "BareIt Coward #',
                        tokenId.toString(),
                        '", "description": "100% onchain proof that this person ran away from a BareIt challenge.", "image": "data:image/svg+xml;base64,',
                        Base64.encode(bytes(svg)),
                        '"}'
                    )
                )
            )
        );
        
        return string(abi.encodePacked("data:application/json;base64,", json));
    }
}
