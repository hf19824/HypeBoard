// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract HypeBoard {
    struct HypeEntry {
        address target;
        string name;
        string reason;
        uint256 totalHype;
        uint256 hypers;
        uint256 createdAt;
    }

    HypeEntry[] public entries;
    mapping(address => uint256) public targetEntry;
    mapping(address => bool) public hasEntry;
    mapping(uint256 => mapping(address => uint256)) public myHype;

    function register(string calldata name, string calldata reason) external returns (uint256) {
        require(!hasEntry[msg.sender], "Already registered");
        uint256 id = entries.length;
        entries.push(HypeEntry(msg.sender, name, reason, 0, 0, block.timestamp));
        targetEntry[msg.sender] = id;
        hasEntry[msg.sender] = true;
        return id;
    }

    function hype(uint256 id) external payable {
        require(msg.value > 0, "Send some hype");
        require(entries[id].target != msg.sender, "Can't hype yourself");
        if (myHype[id][msg.sender] == 0) entries[id].hypers++;
        myHype[id][msg.sender] += msg.value;
        entries[id].totalHype += msg.value;
        payable(entries[id].target).transfer(msg.value);
    }

    function getLeaderboard(uint256 count) external view returns (HypeEntry[] memory) {
        uint256 total = entries.length;
        uint256 n = count > total ? total : count;
        HypeEntry[] memory result = new HypeEntry[](n);
        // Simple copy (not sorted, UI can sort)
        for (uint256 i = 0; i < n; i++) result[i] = entries[i];
        return result;
    }

    function getEntry(uint256 id) external view returns (HypeEntry memory) { return entries[id]; }
    function totalEntries() external view returns (uint256) { return entries.length; }
}
