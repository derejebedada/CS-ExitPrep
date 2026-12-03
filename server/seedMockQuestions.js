
import 'dotenv/config'
import mongoose from 'mongoose'

import { connectDB } from './config/database.js'
import Theme from './models/Theme.js'
import Subject from './models/Subject.js'
import Topic from './models/Topic.js'
import Question from './models/Question.js'
import User from './models/User.js'

// Each question:
// [themeCode, subjectName, topicName, difficulty, questionText,
//  [optionA, optionB, optionC, optionD], correctAnswerIndex, explanation]

const q = (theme, subject, topic, difficulty, question, options, answer, explanation) => ({
  theme,
  subject,
  topic,
  difficulty,
  questionText: question,
  options,
  correctAnswer: answer,
  explanation
})

const questions = [

  // =====================================================
  // THEME 1: SYSTEM DEVELOPMENT
  // =====================================================

  q('SYSTEM_DEV', 'Software Engineering', 'Software Development Life Cycle', 'easy',
    'Which SDLC phase identifies and documents user requirements?',
    ['Implementation', 'Requirements Analysis', 'Maintenance', 'Testing'], 1,
    'Requirements analysis gathers and documents the needs of users and stakeholders.'),

  q('SYSTEM_DEV', 'Software Engineering', 'Software Development Life Cycle', 'easy',
    'Which SDLC phase converts requirements into a technical solution structure?',
    ['Design', 'Testing', 'Deployment', 'Maintenance'], 0,
    'The design phase defines the architecture, components, interfaces, and data structures.'),

  q('SYSTEM_DEV', 'Software Engineering', 'Software Testing', 'easy',
    'What is the primary purpose of software testing?',
    ['To increase code length', 'To find defects and verify behavior', 'To replace documentation', 'To remove requirements'], 1,
    'Testing checks whether software behaves as expected and helps discover defects.'),

  q('SYSTEM_DEV', 'Software Engineering', 'Software Testing', 'medium',
    'Which testing level checks an individual function or module?',
    ['System testing', 'Acceptance testing', 'Unit testing', 'Integration testing'], 2,
    'Unit testing verifies small individual units of software in isolation.'),

  q('SYSTEM_DEV', 'Software Engineering', 'Software Development Models', 'medium',
    'Which development model emphasizes short iterations and frequent customer feedback?',
    ['Waterfall', 'Agile', 'Big Bang', 'V-Model'], 1,
    'Agile uses iterative development and frequent feedback to adapt to changing requirements.'),

  q('SYSTEM_DEV', 'Software Engineering', 'Software Maintenance', 'medium',
    'Corrective maintenance is performed mainly to:',
    ['Add unrelated features', 'Fix discovered faults', 'Change the programming language', 'Create initial requirements'], 1,
    'Corrective maintenance fixes errors found after software has been delivered.'),

  q('SYSTEM_DEV', 'Software Engineering', 'Software Quality', 'medium',
    'Which software quality attribute describes how easily a system can be modified?',
    ['Portability', 'Maintainability', 'Usability', 'Availability'], 1,
    'Maintainability measures how easily software can be corrected, adapted, and improved.'),

  q('SYSTEM_DEV', 'Software Engineering', 'Software Project Management', 'medium',
    'What is the main purpose of a project risk management process?',
    ['Guarantee zero defects', 'Identify and manage uncertainties', 'Remove project planning', 'Increase project scope continuously'], 1,
    'Risk management identifies potential problems and plans responses to reduce their impact.'),

  q('SYSTEM_DEV', 'Software Engineering', 'Software Requirements', 'easy',
    'Which is an example of a non-functional requirement?',
    ['The user can reset a password', 'The system generates a report', 'The page loads within two seconds', 'The user can create an account'], 2,
    'Performance requirements describe how well a system operates rather than a specific function.'),

  q('SYSTEM_DEV', 'Software Engineering', 'Software Design', 'medium',
    'What does high cohesion in a software module mean?',
    ['Its responsibilities are closely related', 'It depends on many unrelated modules', 'It contains duplicated code', 'It has no defined purpose'], 0,
    'High cohesion means a module focuses on a closely related set of responsibilities.'),

  q('SYSTEM_DEV', 'Web Programming', 'HTTP', 'easy',
    'Which HTTP method is commonly used to retrieve a resource?',
    ['POST', 'GET', 'DELETE', 'PATCH'], 1,
    'GET requests retrieve a representation of a resource from a server.'),

  q('SYSTEM_DEV', 'Web Programming', 'HTML', 'easy',
    'Which HTML element creates a hyperlink?',
    ['<link>', '<a>', '<href>', '<url>'], 1,
    'The anchor element, written as a, creates hyperlinks using its href attribute.'),

  q('SYSTEM_DEV', 'Web Programming', 'CSS', 'easy',
    'Which CSS property changes the text color?',
    ['font-style', 'background-color', 'color', 'text-size'], 2,
    'The color property sets the foreground color of text.'),

  q('SYSTEM_DEV', 'Web Programming', 'JavaScript', 'medium',
    'Which JavaScript keyword declares a block-scoped variable that can be reassigned?',
    ['const', 'let', 'static', 'final'], 1,
    'let declares a block-scoped variable that can be reassigned.'),

  q('SYSTEM_DEV', 'Web Programming', 'Web APIs', 'medium',
    'What does REST commonly use to identify and manipulate resources?',
    ['URLs and HTTP methods', 'Only HTML forms', 'Operating system processes', 'Database triggers'], 0,
    'REST APIs commonly expose resources through URLs and use HTTP methods to operate on them.'),

  q('SYSTEM_DEV', 'Web Programming', 'Client Server Architecture', 'easy',
    'In a client-server architecture, what is the main role of the server?',
    ['Only display local graphics', 'Provide services and respond to client requests', 'Replace the network', 'Compile every client program'], 1,
    'The server provides resources or services and responds to requests from clients.'),

  q('SYSTEM_DEV', 'Web Programming', 'Web Security', 'medium',
    'Which practice helps prevent SQL injection in a web application?',
    ['String concatenation for every query', 'Parameterized queries', 'Disabling validation', 'Using longer URLs'], 1,
    'Parameterized queries separate SQL instructions from user-supplied data.'),

  q('SYSTEM_DEV', 'Database Systems', 'Relational Database', 'easy',
    'In a relational database, what is a primary key?',
    ['A field that uniquely identifies each row', 'A field containing only images', 'A duplicate record', 'A query result'], 0,
    'A primary key uniquely identifies each record in a table.'),

  q('SYSTEM_DEV', 'Database Systems', 'Database Normalization', 'medium',
    'Which normal form requires every non-key attribute to depend on the whole candidate key?',
    ['First Normal Form', 'Second Normal Form', 'Third Normal Form', 'Fourth Normal Form'], 1,
    'Second Normal Form removes partial dependencies on part of a candidate key.'),

  q('SYSTEM_DEV', 'Database Systems', 'SQL', 'easy',
    'Which SQL command retrieves data from a table?',
    ['INSERT', 'SELECT', 'UPDATE', 'DROP'], 1,
    'SELECT retrieves rows and columns from database tables.'),

  // =====================================================
  // THEME 2: PROGRAMMING AND ALGORITHMS
  // =====================================================

  q('PROGRAMMING_ALGORITHMS', 'Computer Programming', 'Programming Fundamentals', 'easy',
    'Which programming construct repeatedly executes a block while a condition is true?',
    ['Selection', 'Loop', 'Declaration', 'Comment'], 1,
    'A loop repeats instructions while its continuation condition is satisfied.'),

  q('PROGRAMMING_ALGORITHMS', 'Computer Programming', 'Data Types', 'easy',
    'Which data type is most appropriate for storing true or false?',
    ['Integer', 'Boolean', 'String', 'Character'], 1,
    'A Boolean value represents one of two logical states: true or false.'),

  q('PROGRAMMING_ALGORITHMS', 'Computer Programming', 'Functions', 'easy',
    'What is a function in programming?',
    ['A reusable block of code that performs a task', 'A hardware component', 'A database table', 'A network cable'], 0,
    'Functions organize reusable instructions that can be called when needed.'),

  q('PROGRAMMING_ALGORITHMS', 'Computer Programming', 'Arrays', 'easy',
    'In most zero-indexed languages, what is the index of the first array element?',
    ['0', '1', '-1', '10'], 0,
    'Zero-indexed arrays begin at index zero.'),

  q('PROGRAMMING_ALGORITHMS', 'Computer Programming', 'Recursion', 'medium',
    'What is essential for a recursive function to avoid infinite recursion?',
    ['A global variable', 'A base case', 'A database connection', 'An infinite loop'], 1,
    'A base case stops recursive calls when a terminating condition is reached.'),

  q('PROGRAMMING_ALGORITHMS', 'Computer Programming', 'Exception Handling', 'medium',
    'What is the purpose of exception handling?',
    ['To manage runtime errors', 'To increase screen resolution', 'To create hardware', 'To remove all variables'], 0,
    'Exception handling allows a program to respond to exceptional runtime conditions.'),

  q('PROGRAMMING_ALGORITHMS', 'Computer Programming', 'Pointers', 'medium',
    'What does a pointer typically store?',
    ['A memory address', 'A complete operating system', 'A database schema', 'A network protocol'], 0,
    'A pointer stores the memory address of another value or object.'),

  q('PROGRAMMING_ALGORITHMS', 'Object Oriented Programming', 'OOP Principles', 'easy',
    'Which OOP principle combines data and the methods that operate on it?',
    ['Inheritance', 'Encapsulation', 'Compilation', 'Iteration'], 1,
    'Encapsulation bundles data and related methods while controlling access to internal state.'),

  q('PROGRAMMING_ALGORITHMS', 'Object Oriented Programming', 'Inheritance', 'easy',
    'What does inheritance allow a class to do?',
    ['Acquire properties and methods from another class', 'Execute without memory', 'Avoid all constructors', 'Convert source code into machine code'], 0,
    'Inheritance allows a derived class to reuse and extend features of a base class.'),

  q('PROGRAMMING_ALGORITHMS', 'Object Oriented Programming', 'Polymorphism', 'medium',
    'What is polymorphism in object-oriented programming?',
    ['One interface with multiple possible implementations', 'One class with no methods', 'A program without objects', 'A database backup method'], 0,
    'Polymorphism allows different object types to respond to the same interface in different ways.'),

  q('PROGRAMMING_ALGORITHMS', 'Object Oriented Programming', 'Abstraction', 'medium',
    'What is the main goal of abstraction?',
    ['Expose essential features while hiding unnecessary details', 'Show every internal implementation detail', 'Duplicate all methods', 'Prevent object creation'], 0,
    'Abstraction simplifies use by exposing essential behavior and hiding implementation details.'),

  q('PROGRAMMING_ALGORITHMS', 'Object Oriented Programming', 'Constructors', 'easy',
    'What is the usual purpose of a constructor?',
    ['Initialize a newly created object', 'Destroy the operating system', 'Sort a database', 'Connect two networks'], 0,
    'A constructor initializes an object when it is created.'),

  q('PROGRAMMING_ALGORITHMS', 'Object Oriented Programming', 'Method Overriding', 'medium',
    'When does method overriding occur?',
    ['A subclass provides its own implementation of an inherited method', 'A variable changes its value', 'A method is deleted from every class', 'A class has no parent'], 0,
    'Overriding lets a subclass replace inherited method behavior.'),

  q('PROGRAMMING_ALGORITHMS', 'Design and Analysis of Algorithms', 'Algorithm Complexity', 'easy',
    'What does Big-O notation describe?',
    ['An upper bound on growth rate', 'The exact running time on every computer', 'The number of programmers', 'The size of a monitor'], 0,
    'Big-O describes an asymptotic upper bound on an algorithm’s resource growth.'),

  q('PROGRAMMING_ALGORITHMS', 'Design and Analysis of Algorithms', 'Algorithm Complexity', 'medium',
    'What is the time complexity of binary search on a sorted array?',
    ['O(n)', 'O(log n)', 'O(n²)', 'O(1) always'], 1,
    'Binary search halves the remaining search interval at each step.'),

  q('PROGRAMMING_ALGORITHMS', 'Design and Analysis of Algorithms', 'Sorting Algorithms', 'easy',
    'Which sorting algorithm repeatedly compares and swaps adjacent elements?',
    ['Merge sort', 'Bubble sort', 'Counting sort', 'Radix sort'], 1,
    'Bubble sort repeatedly compares adjacent elements and swaps them when out of order.'),

  q('PROGRAMMING_ALGORITHMS', 'Design and Analysis of Algorithms', 'Algorithm Strategies', 'medium',
    'Which algorithm design strategy divides a problem into smaller subproblems and combines their solutions?',
    ['Divide and conquer', 'Brute force only', 'Random guessing', 'Linear scanning'], 0,
    'Divide and conquer solves smaller subproblems and combines their results.'),

  q('PROGRAMMING_ALGORITHMS', 'Design and Analysis of Algorithms', 'Greedy Algorithms', 'medium',
    'A greedy algorithm typically makes which type of choice?',
    ['A locally optimal choice at each step', 'A choice after examining every possible future', 'Only a random choice', 'No choice at all'], 0,
    'Greedy algorithms make locally optimal decisions with the aim of obtaining a global solution.'),

  q('PROGRAMMING_ALGORITHMS', 'Data Structures and Algorithms', 'Stacks', 'easy',
    'Which principle does a stack follow?',
    ['FIFO', 'LIFO', 'Random access only', 'Priority first'], 1,
    'A stack follows Last In, First Out: the most recently added item is removed first.'),

  q('PROGRAMMING_ALGORITHMS', 'Data Structures and Algorithms', 'Queues', 'easy',
    'Which principle does a standard queue follow?',
    ['LIFO', 'FIFO', 'Last priority', 'Binary search'], 1,
    'A queue follows First In, First Out: the earliest inserted item is removed first.'),

  q('PROGRAMMING_ALGORITHMS', 'Data Structures and Algorithms', 'Linked Lists', 'easy',
    'What does a typical singly linked-list node contain?',
    ['Data and a reference to the next node', 'Only an array index', 'Two database tables', 'A CPU instruction'], 0,
    'A singly linked-list node stores data and a link to the next node.'),

  q('PROGRAMMING_ALGORITHMS', 'Data Structures and Algorithms', 'Trees', 'medium',
    'In a binary tree, what is the maximum number of children a node can have?',
    ['1', '2', '3', '4'], 1,
    'A binary tree node can have at most two children.'),

  q('PROGRAMMING_ALGORITHMS', 'Data Structures and Algorithms', 'Graphs', 'medium',
    'What does a vertex represent in a graph?',
    ['A node', 'A sorting operation', 'A memory address only', 'A programming language'], 0,
    'A vertex is a node in a graph; edges represent connections between vertices.'),

  // =====================================================
  // THEME 3: NETWORKING AND SECURITY
  // =====================================================

  q('NETWORK_SECURITY', 'Data Communication and Computer Networking', 'OSI Model', 'easy',
    'How many layers are in the OSI reference model?',
    ['4', '5', '7', '8'], 2,
    'The OSI reference model consists of seven layers.'),

  q('NETWORK_SECURITY', 'Data Communication and Computer Networking', 'Network Protocols', 'easy',
    'Which protocol is primarily used to translate domain names into IP addresses?',
    ['FTP', 'DNS', 'SMTP', 'SSH'], 1,
    'DNS resolves domain names to corresponding network records, commonly IP addresses.'),

  q('NETWORK_SECURITY', 'Data Communication and Computer Networking', 'IP Addressing', 'easy',
    'Which IP version uses 128-bit addresses?',
    ['IPv4', 'IPv5', 'IPv6', 'IPX'], 2,
    'IPv6 uses 128-bit addresses, providing a much larger address space than IPv4.'),

  q('NETWORK_SECURITY', 'Data Communication and Computer Networking', 'Transport Layer', 'medium',
    'Which transport protocol provides reliable, connection-oriented delivery?',
    ['UDP', 'TCP', 'IP', 'ARP'], 1,
    'TCP provides connection-oriented communication with sequencing, acknowledgments, and retransmission.'),

  q('NETWORK_SECURITY', 'Data Communication and Computer Networking', 'Network Devices', 'easy',
    'Which device forwards packets between different networks?',
    ['Hub', 'Router', 'Repeater', 'Patch panel'], 1,
    'A router forwards packets between networks using network-layer addressing.'),

  q('NETWORK_SECURITY', 'Data Communication and Computer Networking', 'Subnetting', 'medium',
    'What is the purpose of a subnet mask?',
    ['Identify network and host portions of an IP address', 'Encrypt every packet', 'Assign domain names', 'Replace a router'], 0,
    'A subnet mask identifies which bits of an IPv4 address represent the network and host portions.'),

  q('NETWORK_SECURITY', 'Computer Security', 'Security Principles', 'easy',
    'Which security principle ensures that information is accessible to authorized users when needed?',
    ['Confidentiality', 'Integrity', 'Availability', 'Obfuscation'], 2,
    'Availability ensures systems and information remain accessible when required.'),

  q('NETWORK_SECURITY', 'Computer Security', 'Cryptography', 'easy',
    'What is encryption primarily used for?',
    ['Protecting information from unauthorized reading', 'Increasing file size', 'Deleting user accounts', 'Improving monitor performance'], 0,
    'Encryption transforms readable information into ciphertext to protect confidentiality.'),

  q('NETWORK_SECURITY', 'Computer Security', 'Authentication', 'medium',
    'What is multi-factor authentication?',
    ['Using two or more different authentication factors', 'Using the same password twice', 'Sharing one account', 'Disabling login verification'], 0,
    'MFA combines different factor types, such as knowledge, possession, or inherence.'),

  q('NETWORK_SECURITY', 'Computer Security', 'Malware', 'easy',
    'Which type of malware disguises itself as legitimate software?',
    ['Trojan horse', 'Firewall', 'Patch', 'Load balancer'], 0,
    'A Trojan horse disguises malicious functionality as legitimate or useful software.'),

  q('NETWORK_SECURITY', 'Computer Security', 'Access Control', 'medium',
    'What is the principle of least privilege?',
    ['Give users only the permissions needed for their tasks', 'Give everyone administrator access', 'Disable all access controls', 'Use one shared account'], 0,
    'Least privilege limits permissions to the minimum necessary for assigned responsibilities.'),

  q('NETWORK_SECURITY', 'Network and System Administration', 'System Administration', 'easy',
    'What is the primary purpose of a system backup?',
    ['Restore data after loss or failure', 'Increase CPU clock speed', 'Replace network protocols', 'Prevent all software bugs'], 0,
    'Backups provide copies of data that can be restored after accidental loss or system failure.'),

  q('NETWORK_SECURITY', 'Network and System Administration', 'Network Services', 'medium',
    'Which service automatically assigns IP configuration to network clients?',
    ['DNS', 'DHCP', 'HTTP', 'SMTP'], 1,
    'DHCP dynamically provides IP addresses and other network configuration information.'),

  q('NETWORK_SECURITY', 'Network and System Administration', 'Linux Administration', 'easy',
    'In Linux, which command commonly lists files in the current directory?',
    ['ls', 'cd', 'pwd', 'mkdir'], 0,
    'The ls command lists directory contents.'),

  q('NETWORK_SECURITY', 'Network and System Administration', 'System Monitoring', 'medium',
    'Why do administrators monitor system logs?',
    ['To investigate events and troubleshoot problems', 'To change hardware dimensions', 'To replace user authentication', 'To remove the need for backups'], 0,
    'System logs record events that help administrators diagnose issues and investigate activity.'),

  // =====================================================
  // THEME 4: INTELLIGENT SYSTEMS
  // =====================================================

  q('INTELLIGENT_SYSTEMS', 'Introduction to Artificial Intelligence', 'AI Fundamentals', 'easy',
    'What is the main goal of artificial intelligence?',
    ['Enable machines to perform tasks associated with intelligence', 'Replace all computer hardware', 'Increase internet cable speed', 'Store files permanently'], 0,
    'AI develops systems capable of tasks such as reasoning, learning, perception, and decision-making.'),

  q('INTELLIGENT_SYSTEMS', 'Introduction to Artificial Intelligence', 'Machine Learning', 'easy',
    'What is machine learning?',
    ['A method that enables systems to learn patterns from data', 'A type of computer monitor', 'A network cable standard', 'A database backup method'], 0,
    'Machine learning uses data and algorithms to learn patterns and make predictions or decisions.'),

  q('INTELLIGENT_SYSTEMS', 'Introduction to Artificial Intelligence', 'Supervised Learning', 'medium',
    'Which type of learning uses labeled training examples?',
    ['Unsupervised learning', 'Supervised learning', 'Reinforcement learning', 'Random search'], 1,
    'Supervised learning trains models using examples with known input-output labels.'),

  q('INTELLIGENT_SYSTEMS', 'Introduction to Artificial Intelligence', 'Unsupervised Learning', 'medium',
    'Which task is commonly associated with unsupervised learning?',
    ['Clustering unlabeled data', 'Predicting from labeled examples only', 'Following fixed manual instructions', 'Compiling source code'], 0,
    'Unsupervised learning discovers structure or patterns in data without supplied labels.'),

  q('INTELLIGENT_SYSTEMS', 'Introduction to Artificial Intelligence', 'Search Algorithms', 'medium',
    'Which search algorithm uses a heuristic to guide exploration toward a goal?',
    ['A* search', 'Linear search', 'Bubble sort', 'Insertion sort'], 0,
    'A* combines path cost and a heuristic estimate to guide search.'),

  q('INTELLIGENT_SYSTEMS', 'Introduction to Artificial Intelligence', 'Expert Systems', 'easy',
    'What is a knowledge base in an expert system?',
    ['A collection of domain facts and rules', 'A computer power supply', 'A network switch', 'A list of random passwords'], 0,
    'The knowledge base stores facts and rules used by the expert system.'),

  q('INTELLIGENT_SYSTEMS', 'Introduction to Artificial Intelligence', 'Natural Language Processing', 'medium',
    'Which AI field focuses on enabling computers to process human language?',
    ['Computer graphics', 'Natural Language Processing', 'Database normalization', 'Operating systems'], 1,
    'Natural Language Processing enables computers to analyze, understand, and generate human language.'),

  q('INTELLIGENT_SYSTEMS', 'Introduction to Artificial Intelligence', 'Neural Networks', 'medium',
    'What is an artificial neural network loosely inspired by?',
    ['The structure of biological neural systems', 'The file system of an operating system', 'The layout of a keyboard', 'The structure of a relational table'], 0,
    'Artificial neural networks are computational models inspired by interconnected biological neurons.'),

  q('INTELLIGENT_SYSTEMS', 'Introduction to Artificial Intelligence', 'Reinforcement Learning', 'medium',
    'In reinforcement learning, how does an agent typically learn?',
    ['By receiving rewards or penalties for actions', 'By only copying source code', 'By sorting a fixed list', 'By reading database indexes'], 0,
    'An agent learns a policy through interaction and feedback in the form of rewards or penalties.'),

  q('INTELLIGENT_SYSTEMS', 'Introduction to Artificial Intelligence', 'AI Evaluation', 'medium',
    'In classification, what does accuracy measure?',
    ['The proportion of predictions that are correct', 'The size of the training file', 'The number of input columns only', 'The time required to install software'], 0,
    'Accuracy is the number of correct predictions divided by the total number of predictions.'),

  // =====================================================
  // THEME 5: COMPUTER ARCHITECTURE AND OPERATING SYSTEMS
  // =====================================================

  q('COMPUTER_ARCH_OS', 'Operating System', 'Operating System Fundamentals', 'easy',
    'What is the primary role of an operating system?',
    ['Manage hardware resources and provide services to programs', 'Design web pages', 'Replace the CPU', 'Create network cables'], 0,
    'An operating system manages resources and provides an environment for application execution.'),

  q('COMPUTER_ARCH_OS', 'Operating System', 'Process Management', 'easy',
    'What is a process?',
    ['A program in execution', 'A stored image file', 'A physical network port', 'A database column'], 0,
    'A process is an executing instance of a program with its own execution state and resources.'),

  q('COMPUTER_ARCH_OS', 'Operating System', 'CPU Scheduling', 'medium',
    'Which scheduling algorithm gives each process a fixed time slice in turn?',
    ['Round Robin', 'First Come First Served only', 'Shortest Job First only', 'Priority without preemption'], 0,
    'Round Robin allocates a time quantum to each ready process in cyclic order.'),

  q('COMPUTER_ARCH_OS', 'Operating System', 'Memory Management', 'easy',
    'What is virtual memory?',
    ['A memory management technique that uses secondary storage to extend address space', 'A physical CPU register', 'A type of keyboard', 'A network topology'], 0,
    'Virtual memory provides processes with a logical address space that can exceed available physical RAM.'),

  q('COMPUTER_ARCH_OS', 'Operating System', 'Deadlocks', 'medium',
    'Which condition is necessary for a deadlock to occur?',
    ['Circular wait', 'Unlimited resources', 'No process holding resources', 'No resource competition'], 0,
    'Circular wait is one of the four Coffman conditions necessary for deadlock.'),

  q('COMPUTER_ARCH_OS', 'Operating System', 'File Systems', 'easy',
    'What is the purpose of a file system?',
    ['Organize and manage data stored on storage devices', 'Execute network routing', 'Increase CPU frequency', 'Translate programming languages'], 0,
    'A file system organizes, stores, retrieves, and manages files and directories.'),

  q('COMPUTER_ARCH_OS', 'Operating System', 'Synchronization', 'medium',
    'What is a race condition?',
    ['A result that depends on the unpredictable timing of concurrent operations', 'A fixed order of sequential instructions', 'A disk formatting method', 'A network addressing scheme'], 0,
    'A race condition occurs when concurrent operations access shared state and outcomes depend on timing.'),

  q('COMPUTER_ARCH_OS', 'Operating System', 'System Calls', 'medium',
    'What is a system call?',
    ['A controlled interface through which a program requests an OS service', 'A call between two database tables', 'A hardware cooling process', 'A programming comment'], 0,
    'System calls allow user programs to request services from the operating system kernel.'),

  q('COMPUTER_ARCH_OS', 'Computer Organization and Architecture', 'CPU Organization', 'easy',
    'Which CPU component performs arithmetic and logical operations?',
    ['ALU', 'RAM', 'Control bus', 'Hard disk'], 0,
    'The Arithmetic Logic Unit performs arithmetic calculations and logical operations.'),

  q('COMPUTER_ARCH_OS', 'Computer Organization and Architecture', 'Memory Hierarchy', 'easy',
    'Which memory is generally the fastest among these options?',
    ['Hard disk', 'RAM', 'CPU register', 'Optical disk'], 2,
    'CPU registers are located inside the processor and provide extremely fast access.'),

  q('COMPUTER_ARCH_OS', 'Computer Organization and Architecture', 'Instruction Cycle', 'medium',
    'Which sequence best represents the basic instruction cycle?',
    ['Fetch, decode, execute', 'Compile, print, delete', 'Read, write, format', 'Connect, transmit, disconnect'], 0,
    'The processor fetches an instruction, decodes it, and then executes it.'),

  q('COMPUTER_ARCH_OS', 'Computer Organization and Architecture', 'Number Systems', 'easy',
    'What is the binary representation of decimal number 5?',
    ['100', '101', '110', '111'], 1,
    'Decimal 5 equals binary 101 because 4 + 1 = 5.'),

  q('COMPUTER_ARCH_OS', 'Computer Organization and Architecture', 'Cache Memory', 'medium',
    'Why is cache memory used in computer systems?',
    ['To reduce average memory access time', 'To permanently replace secondary storage', 'To increase monitor size', 'To store network passwords only'], 0,
    'Cache stores frequently used data closer to the CPU to reduce access latency.'),

  q('COMPUTER_ARCH_OS', 'Computer Organization and Architecture', 'Computer Buses', 'medium',
    'Which bus carries the address of a memory location?',
    ['Data bus', 'Address bus', 'Control bus', 'Power bus'], 1,
    'The address bus carries the address specifying a memory or I/O location.'),

  q('COMPUTER_ARCH_OS', 'Computer Organization and Architecture', 'Computer Architecture', 'medium',
    'What is the main characteristic of a Harvard architecture?',
    ['Separate instruction and data memories or pathways', 'Only one register exists', 'No control unit is needed', 'It cannot execute programs'], 0,
    'Harvard architecture separates instruction storage and data storage, often with separate pathways.'),

  // =====================================================
  // THEME 6: COMPILER AND COMPLEXITY
  // =====================================================

  q('COMPILER_COMPLEXITY', 'Automata and Complexity Theory', 'Finite Automata', 'easy',
    'What is a finite automaton commonly used to recognize?',
    ['Regular languages', 'All possible languages', 'Only context-sensitive languages', 'Database schemas'], 0,
    'Finite automata recognize regular languages.'),

  q('COMPILER_COMPLEXITY', 'Automata and Complexity Theory', 'DFA', 'easy',
    'In a deterministic finite automaton, how many transitions are defined for each state and input symbol?',
    ['Exactly one', 'Zero or more', 'Exactly two', 'Unlimited'], 0,
    'A DFA has exactly one defined transition for each state and input symbol.'),

  q('COMPILER_COMPLEXITY', 'Automata and Complexity Theory', 'Regular Expressions', 'medium',
    'Which operation in regular expressions represents a choice between alternatives?',
    ['Concatenation', 'Union', 'Kleene closure', 'Complement only'], 1,
    'Union represents alternatives: a string may belong to either language.'),

  q('COMPILER_COMPLEXITY', 'Automata and Complexity Theory', 'Context Free Grammars', 'medium',
    'Which machine model recognizes context-free languages?',
    ['Finite automaton', 'Pushdown automaton', 'Simple counter', 'Combinational circuit'], 1,
    'A pushdown automaton uses a stack and recognizes context-free languages.'),

  q('COMPILER_COMPLEXITY', 'Automata and Complexity Theory', 'Turing Machines', 'medium',
    'What distinguishes a Turing machine from a finite automaton?',
    ['It has an unbounded tape model for memory', 'It cannot read input', 'It has no transition rules', 'It only recognizes regular expressions'], 0,
    'A Turing machine has an unbounded tape model that provides more computational power than a finite automaton.'),

  q('COMPILER_COMPLEXITY', 'Automata and Complexity Theory', 'Computational Complexity', 'medium',
    'What does the class P represent?',
    ['Problems solvable in polynomial time by a deterministic machine', 'Problems that cannot be computed', 'Problems requiring exponential space only', 'All undecidable problems'], 0,
    'P is the class of decision problems solvable in polynomial time by a deterministic algorithm.'),

  q('COMPILER_COMPLEXITY', 'Automata and Complexity Theory', 'Computational Complexity', 'medium',
    'What is the central question associated with the P versus NP problem?',
    ['Whether P equals NP', 'Whether all programs use recursion', 'Whether every language is regular', 'Whether computers need memory'], 0,
    'The P versus NP problem asks whether every problem whose solution can be verified efficiently can also be solved efficiently.'),

  q('COMPILER_COMPLEXITY', 'Automata and Complexity Theory', 'Language Theory', 'easy',
    'Which formal language class is the most restrictive in the Chomsky hierarchy?',
    ['Type 0', 'Type 1', 'Type 2', 'Type 3'], 3,
    'Type 3 regular languages are the most restrictive class in the Chomsky hierarchy.'),

  q('COMPILER_COMPLEXITY', 'Automata and Complexity Theory', 'Decidability', 'medium',
    'What is a decidable problem?',
    ['A problem for which an algorithm always halts with the correct yes-or-no answer', 'A problem that has no input', 'A problem solved only by guessing', 'A problem that always runs forever'], 0,
    'A decidable decision problem has an algorithm that halts on every input and returns the correct answer.'),

  q('COMPILER_COMPLEXITY', 'Automata and Complexity Theory', 'Pumping Lemma', 'hard',
    'What is a common use of the pumping lemma for regular languages?',
    ['Proving that certain languages are not regular', 'Finding the shortest path in a graph', 'Sorting an array', 'Optimizing SQL queries'], 0,
    'The pumping lemma can be used to show that a language cannot be regular by contradiction.'),

  q('COMPILER_COMPLEXITY', 'Compiler Design', 'Compiler Phases', 'easy',
    'Which compiler phase converts source characters into tokens?',
    ['Lexical analysis', 'Code generation', 'Optimization', 'Linking'], 0,
    'Lexical analysis groups source characters into tokens such as identifiers and keywords.'),

  q('COMPILER_COMPLEXITY', 'Compiler Design', 'Syntax Analysis', 'easy',
    'What is the main purpose of a parser?',
    ['Check grammatical structure using language rules', 'Execute machine instructions', 'Manage network traffic', 'Allocate disk space'], 0,
    'A parser checks whether the token sequence conforms to the grammar of the language.'),

  q('COMPILER_COMPLEXITY', 'Compiler Design', 'Semantic Analysis', 'medium',
    'Which issue is typically detected during semantic analysis?',
    ['Using an undeclared variable', 'An invalid character in a token', 'A missing network cable', 'A full hard disk'], 0,
    'Semantic analysis checks meaning-related rules, such as declarations and type compatibility.'),

  q('COMPILER_COMPLEXITY', 'Compiler Design', 'Intermediate Representation', 'medium',
    'Why do compilers often use an intermediate representation?',
    ['To make optimization and translation between languages easier', 'To replace the source code editor', 'To store user passwords', 'To avoid parsing'], 0,
    'An intermediate representation provides a convenient form for analysis, optimization, and target-code generation.'),

  q('COMPILER_COMPLEXITY', 'Compiler Design', 'Code Optimization', 'medium',
    'What is the goal of compiler optimization?',
    ['Improve generated code while preserving program behavior', 'Change the meaning of the program', 'Remove all variables', 'Convert every program into HTML'], 0,
    'Compiler optimization improves properties such as execution speed or code size without changing program semantics.'),

  q('COMPILER_COMPLEXITY', 'Compiler Design', 'Symbol Tables', 'medium',
    'What information is commonly stored in a compiler symbol table?',
    ['Identifiers and their attributes', 'Only source code comments', 'Network packet contents', 'Operating system passwords'], 0,
    'A symbol table records identifiers and information such as their types, scopes, and locations.'),

  q('COMPILER_COMPLEXITY', 'Compiler Design', 'Code Generation', 'medium',
    'What is the main output of the code generation phase?',
    ['Target code', 'A requirements document', 'A database backup', 'A network diagram'], 0,
    'Code generation translates the intermediate representation into target machine or assembly code.'),

  q('COMPILER_COMPLEXITY', 'Compiler Design', 'Lexical Analysis', 'easy',
    'Which of the following is usually a token category?',
    ['Identifier', 'Hard disk', 'Router', 'Process scheduler'], 0,
    'An identifier is a common token category representing names used in source code.'),

  q('COMPILER_COMPLEXITY', 'Compiler Design', 'Parsing Techniques', 'hard',
    'Which parsing approach constructs a parse tree starting from the grammar start symbol?',
    ['Top-down parsing', 'Bottom-up parsing', 'Lexical scanning only', 'Code linking'], 0,
    'Top-down parsing begins with the start symbol and attempts to derive the input string.'),

  q('COMPILER_COMPLEXITY', 'Compiler Design', 'Compiler Errors', 'easy',
    'An expression that violates the grammar of a programming language usually causes which error?',
    ['Syntax error', 'Network error', 'Hardware error', 'Authentication error'], 0,
    'A syntax error occurs when the token sequence does not follow the language grammar.'),

]

const seedMockQuestions = async () => {
  try {
    await connectDB()

    console.log('\nPreparing to seed 100 CS ExitPrep questions...\n')

    // Find the existing active administrator.
    const admin = await User.findOne({
      role: 'admin',
      isActive: true
    })

    if (!admin) {
      throw new Error('No active admin account found. Create your admin account first.')
    }

    // Check that all six themes exist.
    const themes = await Theme.find({ isActive: true })
    const themeMap = new Map(themes.map(theme => [theme.code, theme]))

    // Cache subjects to avoid repeated database queries.
    const subjects = await Subject.find({ isActive: true })
    const subjectMap = new Map(
      subjects.map(subject => [`${subject.theme.toString()}_${subject.name}`, subject])
    )

    let inserted = 0
    let skipped = 0

    for (const item of questions) {
      const theme = themeMap.get(item.theme)

      if (!theme) {
        throw new Error(`Theme not found: ${item.theme}`)
      }

      const subject = subjectMap.get(`${theme._id.toString()}_${item.subject}`)

      if (!subject) {
        throw new Error(
          `Subject not found: ${item.subject} under ${theme.name}`
        )
      }

      // Skip an existing question with the same text.
      const existingQuestion = await Question.findOne({
        questionText: item.questionText
      })

      if (existingQuestion) {
        skipped++
        continue
      }

      // Link an existing topic if its title matches.
      const topicRecord = await Topic.findOne({
        subject: subject._id,
        title: item.topic,
        isActive: true
      })

      await Question.create({
        questionText: item.questionText,
        options: item.options,
        correctAnswer: item.correctAnswer,
        explanation: item.explanation,
        subject: subject.name,
        topic: item.topic,
        themeRef: theme._id,
        subjectRef: subject._id,
        topicRef: topicRecord?._id || null,
        difficulty: item.difficulty,
        status: 'published',
        createdBy: admin._id,
        source: 'manual',
        reviewStatus: 'not_required'
      })

      inserted++
    }

    console.log('======================================')
    console.log('CS ExitPrep Mock Questions Seed Result')
    console.log('======================================')
    console.log(`Questions in seed file: ${questions.length}`)
    console.log(`New questions inserted: ${inserted}`)
    console.log(`Existing questions skipped: ${skipped}`)
    console.log('======================================')
    console.log('Question seeding completed successfully!')

  } catch (error) {
    console.error('\nQuestion seeding failed:', error.message)
    process.exitCode = 1

  } finally {
    await mongoose.disconnect()
  }
}

seedMockQuestions()
