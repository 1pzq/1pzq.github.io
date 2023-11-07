---
layout:     post
title:      Ethernaut靶场
subtitle:   解题以及心得
date:       2023-11-07
author:     PZQ
header-img: img/post-bg-debug.png
catalog: true
tags:
    - Ethernaut靶场
    - 心得体会
---

# Fallback
### 下面是代码部分
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract Fallback {

  mapping(address => uint) public contributions;
  address public owner;

  constructor() {
    owner = msg.sender;
    contributions[msg.sender] = 1000 * (1 ether);
  }

  modifier onlyOwner {
        require(
            msg.sender == owner,
            "caller is not the owner"
        );
        _;
    }

  function contribute() public payable {
    require(msg.value < 0.001 ether);
    contributions[msg.sender] += msg.value;
    if(contributions[msg.sender] > contributions[owner]) {
      owner = msg.sender;
    }
  }
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract Fallback {

  mapping(address => uint) public contributions;
  address public owner;

  constructor() {
    owner = msg.sender;
    contributions[msg.sender] = 1000 * (1 ether);
  }

  modifier onlyOwner {
        require(
            msg.sender == owner,
            "caller is not the owner"
        );
        _;
    }

  function contribute() public payable {
    require(msg.value < 0.001 ether);
    contributions[msg.sender] += msg.value;
    if(contributions[msg.sender] > contributions[owner]) {
      owner = msg.sender;
    }
  }
function getContribution() public view returns (uint) {
    return contributions[msg.sender];
  }

  function withdraw() public onlyOwner {
    payable(owner).transfer(address(this).balance);
  }

  receive() external payable {
    require(msg.value > 0 && contributions[msg.sender] > 0);
    owner = msg.sender;
  }
}


```
### 这道题的目标是获取合约的所有权，然后将余额减少到0
### 这道题的关键就在于这句代码
```solidity
receive() external payable {
    require(msg.value > 0 && contributions[msg.sender] > 0);
    owner = msg.sender;
  }
```
去判断当前调用者的贡献是否大于0，如果大于0，则执行owner = msg.sender,这样就可以去修改合约的拥有者了
### 解题步骤
1.调用contribute函数  
2.利用Transact调用receive修改owner  
3.调用withdraw进行取款  
### 心得体会
1.做题步骤：这是我第一次做题，最大的感受就是迷茫，当看到代码和要求的时候可以说
