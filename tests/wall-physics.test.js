const cases = [
  ["low mode hides only the dynamic upper wall", ({ targetOpacity }) => {
    assert(targetOpacity("low", 1, 1.7, 0.83) === 0, "low mode must hide the upper wall");
  }],
  ["full mode keeps the upper wall visible", ({ targetOpacity }) => {
    assert(targetOpacity("full", 1, 1.7, 0.83) === 1, "full mode must show the upper wall");
  }],
  ["auto mode fades only a wall facing the camera", ({ targetOpacity }) => {
    assert(targetOpacity("auto", 1, 1.7, 0.83) < 1, "facing wall should fade");
    assert(targetOpacity("auto", 0, 1.7, 0.83) === 1, "side wall should stay visible");
  }],
  ["wall edges block routing in both orientations", ({ wallEdge }) => {
    const walls = [
      { axis: "x", start: 0, end: 3, line: 1, thickness: 0.3 },
      { axis: "z", start: 0, end: 3, line: 1, thickness: 0.3 },
    ];
    assert(wallEdge([1, 0], [1, 1], walls), "horizontal wall edge should block");
    assert(wallEdge([0, 1], [1, 1], walls), "vertical wall edge should block");
    assert(!wallEdge([3, 0], [4, 0], walls), "walking parallel to a wall should remain allowed");
  }],
  ["the door opening remains traversable", ({ wallEdge }) => {
    const southWall = [
      { axis: "x", start: -0.3, end: 3, line: 8.15, thickness: 0.3 },
      { axis: "x", start: 4, end: 7.3, line: 8.15, thickness: 0.3 },
    ];
    assert(!wallEdge([3, 7], [3, 8], southWall), "the omitted door segment must stay open");
    assert(wallEdge([2, 7], [2, 8], southWall), "the solid part of the wall must block");
  }],
  ["pathfinding detours around walls and uses the door gap", ({ findPath, wallEdge }) => {
    const grid = new Set();
    for (let x = 0; x <= 4; x += 1) {
      for (let z = 0; z <= 2; z += 1) grid.add(`${x},${z}`);
    }
    const wall = [{ axis: "x", start: 1, end: 4, line: 1, thickness: 0.3 }];
    const path = findPath(2, 0, 2, 2, (x, z) => !grid.has(`${x},${z}`), wall);
    assert(path, "a route should go around the wall endpoint");
    for (let i = 1; i < path.length; i += 1) {
      assert(!wallEdge(path[i - 1], path[i], wall), "route must not cross a wall edge");
    }

    const sealed = [{ axis: "x", start: -0.3, end: 4.3, line: 1, thickness: 0.3 }];
    assert(findPath(2, 0, 2, 2, (x, z) => !grid.has(`${x},${z}`), sealed) === null,
      "a wall spanning the owned area should prevent the route");
    const southWall = [
      { axis: "x", start: -0.3, end: 3, line: 8.15, thickness: 0.3 },
      { axis: "x", start: 4, end: 7.3, line: 8.15, thickness: 0.3 },
    ];
    const doorGrid = new Set(["3,7", "3,8"]);
    assert(findPath(3, 7, 3, 8, (x, z) => !doorGrid.has(`${x},${z}`), southWall).length === 2,
      "pathfinder should cross through the door opening");
  }],
  ["actors are pushed out of hidden wall geometry", ({ clampActor }) => {
    const wall = [{ axis: "x", start: 0, end: 4, line: 1, thickness: 0.3 }];
    const fromInside = clampActor(2, 0.9, wall);
    const fromOutside = clampActor(2, 1.1, wall);
    assert(fromInside.z <= 0.63 + 1e-8, "actor should be pushed to one side of the wall");
    assert(fromOutside.z >= 1.37 - 1e-8, "actor on the other side should remain on that side");
    const untouched = clampActor(2, 2, wall);
    assert(untouched.z === 2, "distant actor should not move");
  }],
];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

if (typeof require === "function") {
  const test = require("node:test");
  const physics = require("../src/gameplay/wall-physics.js");
  for (const [name, run] of cases) test(name, () => run(physics));
} else {
  function run() {
    ObjC.import("Foundation");
    const sourceFile = ObjC.unwrap($.NSString.stringWithContentsOfFileEncodingError(
      "src/gameplay/wall-physics.js",
      $.NSUTF8StringEncoding,
      null,
    ));
    eval(sourceFile);
    for (const [name, check] of cases) {
      check(globalThis.RestaurantWallPhysics);
      console.log(`ok - ${name}`);
    }
  }
}
