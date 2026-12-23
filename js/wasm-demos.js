/*
 * Shriradhakrishnasharnam Informatics — Shri Software Ecosystem
 * Copyright (C) 2026 B. R. Shriradhakrishnasharnam / Shriradhakrishnasharnam Informatics
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 * See LICENSE for full AGPLv3 terms and NOTICE for trademark & commercial licensing.
 */

(function () {
  'use strict';

  // Minimal WebAssembly binary encoding helpers (100% offline, zero dependencies)
  const I32 = 0x7f;
  const VOID = 0x40;

  function uleb128(value) {
    const out = [];
    let v = value >>> 0;
    do {
      let byte = v & 0x7f;
      v >>>= 7;
      if (v !== 0) byte |= 0x80;
      out.push(byte);
    } while (v !== 0);
    return out;
  }

  function strBytes(str) {
    const enc = new TextEncoder().encode(str);
    return [...uleb128(enc.length), ...enc];
  }

  function section(id, payload) {
    return [id, ...uleb128(payload.length), ...payload];
  }

  function funcType(params, results) {
    return [0x60, ...uleb128(params.length), ...params, ...uleb128(results.length), ...results];
  }

  function funcBody(locals, code) {
    const body = [...uleb128(locals.length)];
    for (const [count, type] of locals) {
      body.push(...uleb128(count), type);
    }
    body.push(...code, 0x0b); // end
    return [...uleb128(body.length), ...body];
  }

  function encodeModule({ types, funcs, memoryPages = 1, exports, bodies }) {
    const magic = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];
    const typeSec = section(1, [...uleb128(types.length), ...types.flat()]);
    const funcSec = section(3, [...uleb128(funcs.length), ...funcs]);
    const memSec = section(5, [0x01, 0x00, ...uleb128(memoryPages)]); // min only
    const expPayload = [...uleb128(exports.length)];
    for (const [name, kind, idx] of exports) {
      expPayload.push(...strBytes(name), kind, ...uleb128(idx));
    }
    const expSec = section(7, expPayload);
    const codeSec = section(10, [...uleb128(bodies.length), ...bodies.flat()]);
    return new Uint8Array([...magic, ...typeSec, ...funcSec, ...memSec, ...expSec, ...codeSec]);
  }

  // Demo 1: add_mul.wasm — add(a,b), sub(a,b), mul(a,b), factorial(n)
  function buildAddMulWasm() {
    const types = [
      funcType([I32, I32], [I32]), // 0: (i32,i32)->i32
      funcType([I32], [I32])       // 1: (i32)->i32
    ];
    // add: local.get 0; local.get 1; i32.add
    const addBody = funcBody([], [0x20, 0x00, 0x20, 0x01, 0x6a]);
    // sub: local.get 0; local.get 1; i32.sub
    const subBody = funcBody([], [0x20, 0x00, 0x20, 0x01, 0x6b]);
    // mul: local.get 0; local.get 1; i32.mul
    const mulBody = funcBody([], [0x20, 0x00, 0x20, 0x01, 0x6c]);
    // factorial(n): res=1 (local 1), i=2 (local 2)
    // loop: if i > n break; res = res * i; i = i + 1; br loop; return res
    const factBody = funcBody([[2, I32]], [
      0x41, 0x01, 0x21, 0x01, // res = 1
      0x41, 0x02, 0x21, 0x02, // i = 2
      0x02, VOID,             // block
        0x03, VOID,           // loop
          0x20, 0x02, 0x20, 0x00, 0x4a, // i > n (i32.gt_s)
          0x0d, 0x01,                   // br_if 1 (break)
          0x20, 0x01, 0x20, 0x02, 0x6c, 0x21, 0x01, // res *= i
          0x20, 0x02, 0x41, 0x01, 0x6a, 0x21, 0x02, // i += 1
          0x0c, 0x00,                               // br 0 (continue)
        0x0b,
      0x0b,
      0x20, 0x01              // return res
    ]);

    return encodeModule({
      types,
      funcs: [0, 0, 0, 1],
      memoryPages: 1,
      exports: [
        ['memory', 0x02, 0],
        ['add', 0x00, 0],
        ['sub', 0x00, 1],
        ['mul', 0x00, 2],
        ['factorial', 0x00, 3]
      ],
      bodies: [addBody, subBody, mulBody, factBody]
    });
  }

  // Demo 2: fibonacci.wasm — fib(n), is_prime(n), fill_fib(count) writes i32 array to memory[0..]
  function buildFibonacciWasm() {
    const types = [
      funcType([I32], [I32]) // 0: (i32)->i32
    ];

    // fib(n): a=0 (1), b=1 (2), i=0 (3), tmp=0 (4)
    const fibBody = funcBody([[4, I32]], [
      0x41, 0x00, 0x21, 0x01, // a = 0
      0x41, 0x01, 0x21, 0x02, // b = 1
      0x41, 0x00, 0x21, 0x03, // i = 0
      0x02, VOID,
        0x03, VOID,
          0x20, 0x03, 0x20, 0x00, 0x4e, // i >= n (i32.ge_s)
          0x0d, 0x01,                   // br_if 1
          0x20, 0x01, 0x20, 0x02, 0x6a, 0x21, 0x04, // tmp = a + b
          0x20, 0x02, 0x21, 0x01,                   // a = b
          0x20, 0x04, 0x21, 0x02,                   // b = tmp
          0x20, 0x03, 0x41, 0x01, 0x6a, 0x21, 0x03, // i += 1
          0x0c, 0x00,
        0x0b,
      0x0b,
      0x20, 0x01
    ]);

    // is_prime(n): if n < 2 return 0; for d=2; d*d<=n; d++ if n%d==0 return 0; return 1
    const primeBody = funcBody([[1, I32]], [
      0x20, 0x00, 0x41, 0x02, 0x48, // n < 2 (i32.lt_s)
      0x04, VOID,
        0x41, 0x00, 0x0f,           // return 0
      0x0b,
      0x41, 0x02, 0x21, 0x01,       // d = 2
      0x02, VOID,
        0x03, VOID,
          0x20, 0x01, 0x20, 0x01, 0x6c, // d*d
          0x20, 0x00, 0x4a,             // d*d > n (i32.gt_s)
          0x0d, 0x01,                   // br_if 1
          0x20, 0x00, 0x20, 0x01, 0x6f, // n % d (i32.rem_s)
          0x45,                         // == 0
          0x04, VOID,
            0x41, 0x00, 0x0f,           // return 0
          0x0b,
          0x20, 0x01, 0x41, 0x01, 0x6a, 0x21, 0x01, // d++
          0x0c, 0x00,
        0x0b,
      0x0b,
      0x41, 0x01
    ]);

    // fill_fib(count): clamps count to 46, stores fib(0..count-1) at memory[i*4], returns count
    // locals: a=1, b=2, i=3, tmp=4
    const fillFibBody = funcBody([[4, I32]], [
      // if count < 0 -> count = 0
      0x20, 0x00, 0x41, 0x00, 0x48,
      0x04, VOID,
        0x41, 0x00, 0x21, 0x00,
      0x0b,
      // if count > 46 -> count = 46 (avoid i32 overflow)
      0x20, 0x00, 0x41, 0x2e, 0x4a,
      0x04, VOID,
        0x41, 0x2e, 0x21, 0x00,
      0x0b,
      0x41, 0x00, 0x21, 0x01, // a = 0
      0x41, 0x01, 0x21, 0x02, // b = 1
      0x41, 0x00, 0x21, 0x03, // i = 0
      0x02, VOID,
        0x03, VOID,
          0x20, 0x03, 0x20, 0x00, 0x4e, // i >= count (i32.ge_s)
          0x0d, 0x01,
          0x20, 0x03, 0x41, 0x04, 0x6c, // addr = i * 4
          0x20, 0x01,                   // value = a
          0x36, 0x02, 0x00,             // i32.store align=4 offset=0
          0x20, 0x01, 0x20, 0x02, 0x6a, 0x21, 0x04, // tmp = a + b
          0x20, 0x02, 0x21, 0x01,                   // a = b
          0x20, 0x04, 0x21, 0x02,                   // b = tmp
          0x20, 0x03, 0x41, 0x01, 0x6a, 0x21, 0x03, // i += 1
          0x0c, 0x00,
        0x0b,
      0x0b,
      0x20, 0x00
    ]);

    return encodeModule({
      types,
      funcs: [0, 0, 0],
      memoryPages: 1,
      exports: [
        ['memory', 0x02, 0],
        ['fib', 0x00, 0],
        ['is_prime', 0x00, 1],
        ['fill_fib', 0x00, 2]
      ],
      bodies: [fibBody, primeBody, fillFibBody]
    });
  }

  // Demo 3: string_cipher.wasm — xor_bytes(offset, len, key)->checksum, checksum(offset, len)->sum
  function buildStringCipherWasm() {
    const types = [
      funcType([I32, I32, I32], [I32]), // 0: (offset, len, key) -> checksum
      funcType([I32, I32], [I32])       // 1: (offset, len) -> checksum
    ];

    // xor_bytes: locals i=3, addr=4, byte=5, sum=6
    const xorBody = funcBody([[4, I32]], [
      0x41, 0x00, 0x21, 0x03, // i = 0
      0x41, 0x00, 0x21, 0x06, // sum = 0
      0x02, VOID,
        0x03, VOID,
          0x20, 0x03, 0x20, 0x01, 0x4e, // i >= len (i32.ge_s)
          0x0d, 0x01,
          0x20, 0x00, 0x20, 0x03, 0x6a, 0x21, 0x04, // addr = offset + i
          0x20, 0x04, 0x2d, 0x00, 0x00,             // byte = i32.load8_u(addr)
          0x20, 0x02, 0x73,                         // byte ^ key (i32.xor)
          0x41, 0xff, 0x01, 0x71,                   // & 0xFF (i32.and)
          0x21, 0x05,
          0x20, 0x04, 0x20, 0x05, 0x3a, 0x00, 0x00, // i32.store8(addr, byte)
          0x20, 0x06, 0x20, 0x05, 0x6a, 0x21, 0x06, // sum += byte
          0x20, 0x03, 0x41, 0x01, 0x6a, 0x21, 0x03, // i += 1
          0x0c, 0x00,
        0x0b,
      0x0b,
      0x20, 0x06
    ]);

    // checksum: locals i=2, sum=3
    const sumBody = funcBody([[2, I32]], [
      0x41, 0x00, 0x21, 0x02, // i = 0
      0x41, 0x00, 0x21, 0x03, // sum = 0
      0x02, VOID,
        0x03, VOID,
          0x20, 0x02, 0x20, 0x01, 0x4e, // i >= len (i32.ge_s)
          0x0d, 0x01,
          0x20, 0x03,
          0x20, 0x00, 0x20, 0x02, 0x6a, 0x2d, 0x00, 0x00, // i32.load8_u(offset + i)
          0x6a, 0x21, 0x03,                               // sum += byte
          0x20, 0x02, 0x41, 0x01, 0x6a, 0x21, 0x02,       // i += 1
          0x0c, 0x00,
        0x0b,
      0x0b,
      0x20, 0x03
    ]);

    return encodeModule({
      types,
      funcs: [0, 1],
      memoryPages: 1,
      exports: [
        ['memory', 0x02, 0],
        ['xor_bytes', 0x00, 0],
        ['checksum', 0x00, 1]
      ],
      bodies: [xorBody, sumBody]
    });
  }

  let cache = null;
  function getDemos() {
    if (!cache) {
      cache = {
        'add_mul.wasm': {
          id: 'add_mul.wasm',
          labelKey: 'wasmDemoAdd',
          bytes: buildAddMulWasm(),
          defaultFn: 'factorial',
          defaultA: '10',
          defaultB: '7'
        },
        'fibonacci.wasm': {
          id: 'fibonacci.wasm',
          labelKey: 'wasmDemoFib',
          bytes: buildFibonacciWasm(),
          defaultFn: 'fill_fib',
          defaultA: '16',
          defaultB: '17'
        },
        'string_cipher.wasm': {
          id: 'string_cipher.wasm',
          labelKey: 'wasmDemoCipher',
          bytes: buildStringCipherWasm(),
          defaultFn: 'xor_bytes',
          defaultA: 'Shri Sanganaka!',
          defaultB: '42'
        }
      };
    }
    return cache;
  }

  window.ShriWasmDemos = {
    getDemos,
    getDemoBytes(id) {
      const demos = getDemos();
      return demos[id] ? demos[id].bytes.slice() : null;
    }
  };
})();
