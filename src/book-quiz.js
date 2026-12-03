/* "Check yourself" quizzes, three questions per Rust Book chapter.
   In each question the first option is the right one; the reader shuffles them.
   Written for Pip's Rust Sprint (MIT). Fixes and new questions are very welcome. */
const BK_QUIZ = {
  1: [
    ['Which command starts a new Rust project with Cargo?', ['`cargo new hello`', '`rustc new hello`', '`cargo create hello`', '`cargo init --project hello`'], '`cargo new` makes the folder, `Cargo.toml`, `src/main.rs` and a Git repository for you.'],
    ['What does the `!` in `println!` tell you?', ['It’s a macro, not a normal function', 'It prints to standard error', 'It panics if printing fails', 'It is an unsafe function'], 'Names ending in `!` are macros. They expand into more code at compile time, which is how `println!` can take any number of arguments.'],
    ['Which command checks that your code compiles, without building an executable?', ['`cargo check`', '`cargo test`', '`cargo build --dry-run`', '`cargo verify`'], '`cargo check` skips producing a binary, so it’s much faster. Run it often while you write.']
  ],
  2: [
    ['Why is it `let mut guess = String::new();`?', ['`read_line` writes the input into the string, so it has to be mutable', 'Strings must always be declared `mut`', '`String::new()` only works with `mut`', 'So that `guess` can be shadowed later'], 'Variables are immutable by default. `read_line(&mut guess)` needs a mutable reference to append what the user typed.'],
    ['What does `.expect("Failed to read line")` do with a `Result`?', ['Gives back the `Ok` value, or crashes with that message if it’s an `Err`', 'Ignores the error and carries on', 'Retries until it succeeds', 'Turns the `Result` into an `Option`'], '`expect` is a quick way to say “this should never fail”. Later chapters show how to handle the error properly.'],
    ['`let guess: u32 = guess.trim().parse().expect("…");` reuses the name `guess`. What is this called?', ['Shadowing: a new variable with the same name, here with a new type', 'Mutation of the old variable', 'A compile error: the name is taken', 'Borrowing the old variable'], 'Shadowing makes a brand-new variable. That’s why the type can change from `String` to `u32`.']
  ],
  3: [
    ['What happens with `let x = 5; x = 6;`?', ['It doesn’t compile: `x` is immutable', '`x` becomes 6', 'It panics at runtime', 'It compiles with a warning'], 'Write `let mut x = 5;` if you need to change it.'],
    ['What does `fn five() -> i32 { 5; }` do?', ['It doesn’t compile: the semicolon makes `5` a statement, so the body returns `()`', 'It returns 5', 'It returns 0', 'It panics'], 'The last expression of a block is its value. Adding `;` turns it into a statement that produces nothing.'],
    ['An array index is only known at runtime and it’s past the end. What happens?', ['The program panics with “index out of bounds”', 'It reads whatever memory is there', 'It returns 0', 'The index wraps around'], 'Rust checks every index, so a bad one stops the program instead of reading random memory.']
  ],
  4: [
    ['After `let s1 = String::from("hi"); let s2 = s1;`, which can you still use?', ['Only `s2`', 'Both', 'Only `s1`', 'Neither'], 'The `String` moved into `s2`. `s1` is no longer valid, so the memory is only freed once.'],
    ['How many mutable references to the same value can exist at the same time?', ['One, and no other references while it’s in use', 'As many as you like', 'Two', 'One per thread'], 'One writer or any number of readers, never both. This rule is what prevents data races.'],
    ['What is the type of `&s[0..5]` when `s` is a `String`?', ['`&str`', '`String`', '`&String`', '`[char]`'], 'A string slice, `&str`, points into part of the `String`’s data.']
  ],
  5: [
    ['Which signature lets a method read the struct without taking ownership?', ['`fn area(&self)`', '`fn area(self)`', '`fn area(&mut self)`', '`fn area()`'], '`&self` borrows the instance. `self` would consume it, and `&mut self` would let the method change it.'],
    ['`Rectangle::square(3)` where `square` has no `self` parameter. What is `square`?', ['An associated function, often used as a constructor', 'A method', 'A trait', 'A macro'], 'Associated functions are called with `Type::name()`, like `String::from`.'],
    ['What lets you print a struct with `{:?}`?', ['`#[derive(Debug)]`', '`#[derive(Display)]`', '`#[print]`', 'Nothing, it works on any struct'], '`Debug` can be derived automatically. `Display` (`{}`) has to be written by hand.']
  ],
  6: [
    ['What does Rust use instead of null?', ['`Option<T>`, with `Some(value)` and `None`', 'A null pointer', '`Nil`', '`undefined`'], 'Because `Option<T>` is a different type from `T`, the compiler makes you handle the `None` case.'],
    ['A `match` on an enum leaves out one variant. What happens?', ['It doesn’t compile: matches must cover every case', 'It panics if that variant shows up', 'That variant is ignored', 'It compiles with a warning'], 'Matches are exhaustive. Use `_ =>` when you really mean “everything else”.'],
    ['When is `if let` handier than `match`?', ['When you care about one pattern and want to ignore the rest', 'When matching on numbers', 'Always: `match` is outdated', 'Only inside loops'], '`if let Some(x) = value { … }` is shorter than a `match` with an empty `_ => ()` arm.']
  ],
  7: [
    ['Items inside a module are ___ by default.', ['private', 'public', 'public within the crate', 'exported to crates.io'], 'Add `pub` to make something visible outside its module.'],
    ['What does `use` do?', ['Brings a path into scope so you can use a shorter name', 'Copies the code into your file', 'Downloads a crate', 'Declares a new module'], '`use std::collections::HashMap;` lets you write `HashMap` instead of the full path.'],
    ['In a binary package, which file is the crate root?', ['`src/main.rs`', '`Cargo.toml`', '`src/mod.rs`', '`src/root.rs`'], 'A library crate’s root is `src/lib.rs`. A package can have both.']
  ],
  8: [
    ['Why doesn’t `let c = s[0];` work on a `String`?', ['Strings are UTF-8, and one byte isn’t always one character', 'Strings are immutable', 'You need `mut` first', 'It does work'], 'Use `s.chars()` for characters or `s.bytes()` for bytes, so it’s clear which one you mean.'],
    ['`v` has 3 elements. What does `v.get(100)` return?', ['`None`', 'It panics', '`0`', 'It doesn’t compile'], '`&v[100]` would panic. `get` returns an `Option`, so you decide what to do.'],
    ['How do you insert a value only if the key isn’t already in a `HashMap`?', ['`map.entry(key).or_insert(value)`', '`map.insert(key, value)`', '`map.add(key, value)`', '`map.push(key, value)`'], '`insert` always overwrites. The entry API checks first, and gives you a mutable reference to the value.']
  ],
  9: [
    ['What does the `?` operator do with an `Err`?', ['Returns the error from the current function straight away', 'Panics', 'Ignores it', 'Replaces it with a default value'], 'On `Ok` it unwraps the value; on `Err` it returns early. It saves a lot of `match` boilerplate.'],
    ['When is `panic!` the right choice instead of returning a `Result`?', ['When the program is in a state it can’t recover from, like a bug or a broken promise', 'Whenever anything goes wrong', 'When a file is missing', 'Never'], 'Expected failures (bad input, missing files) should return `Result` so the caller can decide.'],
    ['Can you use `?` in a function that returns `()`?', ['No: the function has to return something the error can go into, like `Result` or `Option`', 'Yes, always', 'Only inside loops', 'Only on nightly Rust'], 'That’s why `main` can be written as `fn main() -> Result<(), Box<dyn Error>>`.']
  ],
  10: [
    ['What does `T: PartialOrd` mean in `fn largest<T: PartialOrd>(list: &[T])`?', ['`T` must be a type whose values can be compared with `<` and `>`', '`T` must be a reference', '`T` must be a number', '`T` must already be sorted'], 'Trait bounds say what a generic type must be able to do.'],
    ['What does a lifetime annotation like `\'a` do?', ['Describes how the lifetimes of references relate, so the compiler can check them', 'Makes a value live longer', 'Allocates memory for the reference', 'Turns a reference into `\'static`'], 'Annotations never change how long anything lives. They only describe it.'],
    ['Do generics make Rust code slower at runtime?', ['No: the compiler makes a specialised copy for each concrete type', 'Yes, every call is looked up at runtime', 'Only in debug builds', 'Only for structs'], 'This is called monomorphization. You pay at compile time, not at runtime.']
  ],
  11: [
    ['Which attribute marks a function as a test?', ['`#[test]`', '`#[cfg(test)]`', '`#[unit]`', '`#[check]`'], '`cargo test` finds and runs every `#[test]` function.'],
    ['What does `#[cfg(test)]` on a module do?', ['Compiles the module only when running tests', 'Marks every function in it as a test', 'Makes the tests run in order', 'Hides the tests from `cargo test`'], 'Test helpers then stay out of your normal build.'],
    ['Where do integration tests go?', ['In a `tests` folder next to `src`', 'In `src/main.rs`', 'In `Cargo.toml`', 'In `src/tests.rs` only'], 'Each file in `tests/` is its own crate that uses your library like any other user would.']
  ],
  12: [
    ['How does minigrep read its command-line arguments?', ['`std::env::args()`', '`std::io::args()`', '`std::process::argv`', '`env!("ARGS")`'], '`env::args()` gives an iterator over the arguments; `.collect()` turns it into a `Vec<String>`.'],
    ['Why print error messages with `eprintln!`?', ['It writes to standard error, so errors don’t end up in redirected output', 'It’s faster', 'It adds colour', 'It also panics'], 'With `cargo run > output.txt`, results go to the file and errors still show on screen.'],
    ['Why move most of the logic from `main.rs` into `lib.rs`?', ['So it can be tested, keeping `main` small', 'Cargo requires it', 'It compiles faster', 'So it can be async'], '`main` then just reads arguments, calls `run`, and handles errors.']
  ],
  13: [
    ['Iterators in Rust are lazy. What does that mean?', ['They do nothing until a method like `collect` or `sum` uses them up', 'They’re slower than loops', 'They run in the background', 'They cache every value'], '`v.iter().map(…)` alone does nothing. The compiler even warns you about it.'],
    ['What does a `move` closure do?', ['Takes ownership of the values it captures', 'Runs on another thread automatically', 'Makes captured values mutable', 'Copies the function body'], 'Useful when the closure outlives the current scope, like when you pass it to a new thread.'],
    ['A closure moves a captured value out of itself. Which trait does it implement?', ['Only `FnOnce`', '`Fn`', '`FnMut`', 'All three'], 'After the value is moved out, the closure can’t be called again, so it can only be called once.']
  ],
  14: [
    ['How is `cargo build --release` different from `cargo build`?', ['It turns on optimisations: slower to build, faster to run', 'It publishes to crates.io', 'It removes `println!` calls', 'There is no difference'], 'Use release builds when you measure speed or ship your program.'],
    ['Which comments become documentation for the item below them?', ['`///` doc comments', '`//` comments', '`/* */` comments', '`#` comments'], '`cargo doc --open` builds HTML docs from them, and code examples inside run as tests.'],
    ['What is a Cargo workspace?', ['A set of packages that share one `Cargo.lock` and output folder', 'A folder Git ignores', 'A VS Code setting', 'A crates.io account'], 'Handy when a project grows into several crates.']
  ],
  15: [
    ['When is `Box<T>` useful?', ['For recursive types, and for putting a value on the heap behind a pointer of known size', 'For sharing ownership', 'For sharing between threads', 'For changing data behind a shared reference'], 'A `List` that contains a `List` needs a `Box`, or its size would be infinite.'],
    ['What does `Rc<T>` give you?', ['Several owners of the same value, on one thread', 'Thread-safe sharing', 'Mutable access from anywhere', 'Automatic cloning of the value'], '`Rc::clone(&a)` just bumps a counter. The value is dropped when the count reaches zero.'],
    ['What does `RefCell<T>` do?', ['Checks the borrowing rules at runtime instead of compile time', 'Makes a value thread-safe', 'Counts references', 'Puts the value on the heap'], 'Break the rules and it panics. This is called interior mutability.']
  ],
  16: [
    ['Why use `Arc<T>` instead of `Rc<T>` across threads?', ['Its reference count is atomic, so it’s safe to share between threads', 'It’s faster', '`Rc` can’t hold a `String`', 'There’s no difference'], 'The compiler won’t let `Rc` cross a thread boundary, because it isn’t `Send`.'],
    ['What does `handle.join()` do?', ['Waits for that thread to finish', 'Stops the thread', 'Starts the thread', 'Lets the thread run on after `main` ends'], 'Without `join`, `main` may finish and end the program before the thread is done.'],
    ['What does `lock()` on a `Mutex<T>` give you?', ['A guard that gives access to the data and unlocks when it’s dropped', 'A copy of the data', 'A reference count', 'A channel'], 'You can’t forget to unlock: it happens when the guard goes out of scope.']
  ],
  17: [
    ['You call an `async fn` but don’t `.await` it. What happens?', ['You get a future, and nothing runs until it’s awaited', 'It runs in the background', 'It runs straight away', 'It doesn’t compile'], 'Futures are lazy, like iterators. The compiler warns you about unused futures.'],
    ['Does Rust’s standard library include an async runtime?', ['No: you choose a runtime crate (the Book’s `trpl` uses Tokio)', 'Yes, `std::async`', 'Yes, Tokio is built in', 'Only on Linux'], 'The language gives you `async` and `await`; a runtime actually runs the futures.'],
    ['What is async best suited to?', ['Many tasks that spend most of their time waiting, like network requests', 'Heavy number crunching', 'Replacing ownership rules', 'Speeding up single calculations'], 'For CPU-heavy work, threads are usually the better tool.']
  ],
  18: [
    ['How do you keep values of different types in one `Vec`, as long as they can all `draw()`?', ['Trait objects, like `Vec<Box<dyn Draw>>`', 'Inheritance from a base class', 'A `Vec<Any>`', 'Generic structs only'], 'A trait object can point at any type that implements the trait.'],
    ['Can a Rust struct inherit fields from another struct?', ['No: Rust uses traits, default methods and composition instead', 'Yes, with `extends`', 'Only enums can', 'Only with `unsafe`'], 'Traits share behaviour; putting one struct inside another shares data.'],
    ['What does using a trait object cost at runtime?', ['Dynamic dispatch: the method is looked up through a table at runtime', 'Nothing at all', 'Garbage collection', 'A copy of the value on every call'], 'It’s a small cost, and it stops some optimisations like inlining.']
  ],
  19: [
    ['Which pattern matches any value without binding it to a name?', ['`_`', '`..`', '`*`', '`?`'], '`..` ignores the remaining parts of a value, like the other fields of a struct.'],
    ['What does `1..=5` match in a pattern?', ['Any value from 1 to 5, including 5', '1 to 4', 'Only 1 and 5', 'A `Range` object'], 'Ranges in patterns work for numbers and `char` values.'],
    ['Why is `let Some(x) = opt;` rejected?', ['`let` needs a pattern that can’t fail, and `Some(x)` fails when `opt` is `None`', '`Some` is private', '`x` is never used', 'It’s accepted'], 'Use `if let`, or `let Some(x) = opt else { return; };`.']
  ],
  20: [
    ['What can you do inside `unsafe` that you can’t do elsewhere?', ['Dereference raw pointers, call unsafe functions, and use mutable statics', 'Switch off the borrow checker', 'Ignore type errors', 'Skip compiling the block'], 'The borrow checker still runs inside `unsafe`; you just get a few extra abilities.'],
    ['What is the newtype pattern for?', ['Wrapping a type in a one-field struct, for example to implement an outside trait on an outside type', 'Creating types at runtime', 'Writing generic code', 'Defining macros'], 'The wrapper is a new, local type, so you are allowed to implement traits on it.'],
    ['How do `macro_rules!` macros work?', ['They match patterns in Rust code and expand into more code', 'They run while the program runs', 'They are ordinary functions', 'They use reflection'], 'This all happens at compile time, before type checking.']
  ],
  21: [
    ['Why use a thread pool instead of one new thread per request?', ['It caps the number of threads, so a flood of requests can’t overwhelm the server', 'Threads can’t be created after startup', '`TcpListener` requires it', 'It makes the server async'], 'A fixed set of workers take jobs from a queue.'],
    ['What does `TcpListener::bind("127.0.0.1:7878")` do?', ['Starts listening for TCP connections on that address and port', 'Connects to a server', 'Sends an HTTP request', 'Opens a browser'], 'Then `listener.incoming()` gives you each connection as it arrives.'],
    ['How does the finished server shut down cleanly?', ['`Drop` for the pool closes the channel so workers stop, then joins each thread', 'It kills the process', 'It panics on purpose', 'It waits for a timeout'], 'Implementing `Drop` lets cleanup happen automatically when the pool goes out of scope.']
  ]
};
const BK_QUIZ_XP = 15;
