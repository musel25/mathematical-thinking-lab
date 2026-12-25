/**
 * Contents of the source books, from public listings (checked 2026-12-21).
 * A reference such as "A5.2" means book A, section 5.2.
 */
export interface Book {
  title: string
  authors: string
  edition: string
  source: string
  sections: Record<string, string>
  note?: string
}

const list = (text: string): Record<string, string> =>
  Object.fromEntries(
    text.trim().split('\n').map((l) => {
      const [, n, title] = /^\s*(\S+)\s+(.+)$/.exec(l)!
      return [n!, title!.trim()]
    }),
  )

export const BOOKS: Record<'F' | 'A' | 'G' | 'O', Book> = {
  F: {
    title: 'Process Skills in Problem Solving, Level 3',
    authors: 'FAN-Math (Li Fanglan)',
    edition: '2nd edition, ISBN 978-981-18-5145-2',
    source: 'https://www.singaporemath.com/products/process-skills-level-3',
    note: 'The 2nd edition has no unit called “Work Backwards”. Earlier printings had one. This curriculum takes that heuristic from AoPS 15.4.',
    sections: list(`
1 Comparison Model: Addition and Subtraction
2 Comparison Model: Multiplication and Division
3 Part-Whole Model: Four Operations
4 Comparison Model: Four Operations
5 Make a Systematic List
6 Look for a Pattern
7 Simplify the Problem
8 Draw a Diagram
9 Make a Supposition
10 Replacement Concept
11 Spatial Visualisation`),
  },
  A: {
    title: 'Prealgebra',
    authors: 'Richard Rusczyk, David Patrick, Ravi Boppana',
    edition: 'Art of Problem Solving, ISBN 978-1-934124-21-5',
    source: 'https://sites.google.com/forsythk12.org/aops/home/prealgebra',
    sections: list(`
1.1 Why Start with Arithmetic?
1.2 Addition
1.3 Multiplication
1.4 Negation
1.5 Subtraction
1.6 Reciprocals
1.7 Division
2.1 Squares
2.2 Higher Exponents
2.3 Zero as an Exponent
2.4 Negative Exponents
3.1 Multiples
3.2 Divisibility Tests
3.3 Prime Numbers
3.4 Prime Factorization
3.5 Least Common Multiple
3.6 Divisors
3.7 Greatest Common Divisor
4.1 What Is a Fraction?
4.2 Multiplying Fractions
4.3 Dividing by a Fraction
4.4 Raising Fractions to Powers
4.5 Simplest Form of a Fraction
4.6 Comparing Fractions
4.7 Adding and Subtracting Fractions
4.8 Mixed Numbers
5.1 Expressions
5.2 Solving Linear Equations I
5.3 Solving Linear Equations II
5.4 Word Problems
5.5 Inequalities
6.1 Arithmetic with Decimals
6.2 Rounding
6.3 Decimals and Fractions
6.4 Repeating Decimals
7.1 What Is a Ratio?
7.2 Multi-way Ratios
7.3 Proportions
7.4 Conversions
7.5 Speed
7.6 Other Rates
8.1 What Is a Percent?
8.2 Percent Word Problems
8.3 Percent Increase and Decrease
9.1 From Squares to Square Roots
9.2 Square Roots of Non-square Integers
9.3 Arithmetic with Square Roots
10.1 Measuring Angles
10.2 Parallel Lines
10.3 Angles in Polygons
11.1 Measuring Segments
11.2 Area
11.3 Circles
12.1 The Pythagorean Theorem
12.2 Some Special Triangles
12.3 Types of Quadrilaterals
13.1 Basic Statistics
13.2 Limits of Basic Statistics
13.3 Tables, Graphs, and Charts
14.1 Counting with Addition and Subtraction
14.2 The Multiplication Principle
14.3 Casework
14.4 Counting Pairs
14.5 Probability
15.1 Find a Pattern
15.2 Make a List
15.3 Draw a Picture
15.4 Work Backwards`),
  },
  G: {
    title: 'Algebra',
    authors: 'I. M. Gelfand, Alexander Shen',
    edition: 'Birkhäuser, ISBN 978-0-8176-3677-7',
    source: 'https://books.google.com/books/about/Algebra.html?id=Z9z7iliyFD0C',
    note: 'The public listing omits sections 9, 34, 48, 56, 59 and 68. Check these titles in a printed copy.',
    sections: list(`
1 Introduction
2 Exchange of terms in addition
3 Exchange of terms in multiplication
4 Addition in the decimal number system
5 The multiplication table and the multiplication algorithm
6 The division algorithm
7 The binary system
8 The commutative law
10 The use of parentheses
11 The distributive law
12 Letters in algebra
13 The addition of negative numbers
14 The multiplication of negative numbers
15 Dealing with fractions
16 Powers
17 Big numbers around us
18 Negative powers
19 Small numbers around us
20 How to multiply powers, or why our definition is convenient
21 The rule of multiplication for powers
22 The square of a sum
23 How to explain the square of the sum formula
24 The difference of squares
25 The cube of the sum formula
26 The formula for the fourth power of a sum
27 Higher powers of a sum and Pascal's triangle
28 Polynomials
29 When are polynomials equal?
30 How many monomials do we get?
31 Coefficients and values
32 Factoring
33 Rational expressions
35 Polynomial and rational fractions in one variable
36 Division of polynomials in one variable; the remainder
37 The remainder when dividing by x − a
38 Values of polynomials, and interpolation
39 Arithmetic progressions
40 The sum of an arithmetic progression
41 Geometric progressions
42 The sum of a geometric progression
43 Different problems about progressions
44 The well-tempered clavier
45 The sum of an infinite geometric progression
46 Equations
47 A short glossary
49 The case p = 0. Square roots
50 Rules for square roots
51 The equation x² + px + q = 0
52 Vieta's theorem
53 Factoring ax² + bx + c
54 A formula for ax² + bx + c = 0
55 One more formula concerning quadratic equations
57 The graph of the quadratic polynomial
58 Quadratic inequalities
60 Biquadratic equations
61 Symmetric equations
62 How to confuse students on an exam
63 Roots
64 Non-integer powers
65 Proving inequalities
66 Arithmetic and geometric means
67 The geometric mean does not exceed the arithmetic mean
69 Geometric illustrations
70 The arithmetic and geometric means of several numbers
71 The quadratic mean
72 The harmonic mean`),
  },
  O: {
    title: 'Elementary Algebra 2e',
    authors: 'OpenStax (supplementary)',
    edition: '2nd edition, open license',
    source: 'https://openstax.org/books/elementary-algebra-2e/pages/1-introduction',
    sections: list(`
1.1 Introduction to Whole Numbers
1.2 Use the Language of Algebra
1.3 Add and Subtract Integers
1.4 Multiply and Divide Integers
1.5 Visualize Fractions
1.6 Add and Subtract Fractions
1.7 Decimals
1.8 The Real Numbers
1.9 Properties of Real Numbers
1.10 Systems of Measurement
2.1 Subtraction and Addition Properties of Equality
2.2 Division and Multiplication Properties of Equality
2.3 Equations with Variables and Constants on Both Sides
2.4 A General Strategy to Solve Linear Equations
2.5 Equations with Fractions or Decimals
2.6 Solve a Formula for a Specific Variable
2.7 Solve Linear Inequalities
3.1 Use a Problem-Solving Strategy
3.2 Percent Applications
3.3 Mixture Applications
3.4 Geometry Applications
3.5 Uniform Motion Applications
3.6 Applications with Linear Inequalities
4.1 The Rectangular Coordinate System
4.2 Graph Linear Equations in Two Variables
4.3 Graph with Intercepts
4.4 Understand Slope of a Line
4.5 The Slope-Intercept Form
4.6 Find the Equation of a Line
4.7 Graphs of Linear Inequalities
5.1 Systems of Equations by Graphing
5.2 Systems of Equations by Substitution
5.3 Systems of Equations by Elimination
5.4 Applications with Systems of Equations
5.5 Mixture Applications with Systems
5.6 Graphing Systems of Linear Inequalities
6.1 Add and Subtract Polynomials
6.2 Multiplication Properties of Exponents
6.3 Multiply Polynomials
6.4 Special Products
6.5 Divide Monomials
6.6 Divide Polynomials
6.7 Integer Exponents and Scientific Notation
7.1 Greatest Common Factor and Factor by Grouping
7.2 Factor Trinomials with Leading Coefficient 1
7.3 Factor General Trinomials
7.4 Factor Special Products
7.5 General Strategy for Factoring
7.6 Quadratic Equations
8.1 Simplify Rational Expressions
8.2 Multiply and Divide Rational Expressions
8.3 Rational Expressions with a Common Denominator
8.4 Rational Expressions with Unlike Denominators
8.5 Complex Rational Expressions
8.6 Solve Rational Equations
8.7 Proportion and Similar Figures
8.8 Uniform Motion and Work Applications
8.9 Direct and Inverse Variation
9.1 Simplify and Use Square Roots
9.2 Simplify Square Roots
9.3 Add and Subtract Square Roots
9.4 Multiply Square Roots
9.5 Divide Square Roots
9.6 Equations with Square Roots
9.7 Higher Roots
9.8 Rational Exponents
10.1 Quadratics by the Square Root Property
10.2 Quadratics by Completing the Square
10.3 Quadratics by the Quadratic Formula
10.4 Applications of Quadratic Equations
10.5 Graphing Quadratic Equations`),
  },
}

export const describeRef = (ref: string) => {
  const book = BOOKS[ref[0] as keyof typeof BOOKS]
  return { book, section: ref.slice(1), title: book?.sections[ref.slice(1)] }
}
