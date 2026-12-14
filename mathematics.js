import { auth, db } from "./firebase-config.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const accessMessage = document.querySelector("#accessMessage");
const learningArea = document.querySelector("#learningArea");
const studentWelcome = document.querySelector("#studentWelcome");
const lessonContent = document.querySelector("#lessonContent");

let accessGranted = false;
let currentStudentId = null;
let topicListenersAdded = false;

// =====================================
// LESSON CONTENT
// =====================================

const wholeNumbersLesson = `
<h2>Whole Numbers</h2>
<h3>1. Introduction</h3>
<p>Whole numbers are numbers that do not contain fractions or decimal parts. They include zero and all positive counting numbers.</p>
<p><strong>Examples:</strong> 0, 1, 2, 3, 4, 5, 10, 100, 250 and 1,000.</p>
<h3>2. Place Value</h3>
<p>Place value tells us the value of a digit according to its position in a number.</p>
<p><strong>Example: 4,582</strong></p>
<ul>
<li>4 = 4 thousands = 4,000</li>
<li>5 = 5 hundreds = 500</li>
<li>8 = 8 tens = 80</li>
<li>2 = 2 units = 2</li>
</ul>
<h3>3. Expanded Form</h3>
<p>Expanded form means writing a number as the sum of the value of each digit.</p>
<p>Example: 4,582 = 4,000 + 500 + 80 + 2.</p>
<h3>4. Worked Example</h3>
<p>Write 7,346 in expanded form.</p>
<p><strong>Answer:</strong> 7,000 + 300 + 40 + 6.</p>
<hr>
<h2>5. Practice Questions</h2>
<div class="practice-question"><label><strong>1.</strong> What is the place value of 6 in 3,642?</label><input id="q1"></div>
<div class="practice-question"><label><strong>2.</strong> Write 5,281 in expanded form.</label><input id="q2"></div>
<div class="practice-question"><label><strong>3.</strong> Which is a whole number: 2.5, 7, ¾ or 4.8?</label><input id="q3"></div>
<div class="practice-question"><label><strong>4.</strong> What is the value of 9 in 9,125?</label><input id="q4"></div>
<div class="practice-question"><label><strong>5.</strong> Write 6,000 + 400 + 20 + 3 in figures.</label><input id="q5"></div>
<button id="checkPractice" type="button">Check My Answers</button>
<div id="practiceResult"></div>
<hr>
<h2>6. Mini Test</h2>
<form id="miniTest">
<p><strong>1. Which of these is a whole number?</strong></p>
<label><input type="radio" name="m1" value="a"> 2.5</label><br>
<label><input type="radio" name="m1" value="b"> 8</label><br>
<label><input type="radio" name="m1" value="c"> ¾</label><br>
<p><strong>2. What is the value of 5 in 5,321?</strong></p>
<label><input type="radio" name="m2" value="a"> 5</label><br>
<label><input type="radio" name="m2" value="b"> 500</label><br>
<label><input type="radio" name="m2" value="c"> 5,000</label><br>
<p><strong>3. What is 4,000 + 300 + 20 + 1?</strong></p>
<label><input type="radio" name="m3" value="a"> 4,321</label><br>
<label><input type="radio" name="m3" value="b"> 4,231</label><br>
<label><input type="radio" name="m3" value="c"> 4,312</label><br>
<p><strong>4. Which digit is in the tens position in 6,482?</strong></p>
<label><input type="radio" name="m4" value="a"> 6</label><br>
<label><input type="radio" name="m4" value="b"> 8</label><br>
<label><input type="radio" name="m4" value="c"> 2</label><br>
<p><strong>5. What is the expanded form of 2,105?</strong></p>
<label><input type="radio" name="m5" value="a"> 2,000 + 100 + 5</label><br>
<label><input type="radio" name="m5" value="b"> 2,000 + 10 + 5</label><br>
<label><input type="radio" name="m5" value="c"> 200 + 100 + 5</label><br>
<button type="submit" id="submitTest">Submit Mini Test</button>
</form>
<div id="testResult"></div>
`;

const factorsLesson = `
<h2>Factors and Multiples</h2>
<h3>1. Factors</h3>
<p>A factor is a number that divides another number exactly without leaving a remainder.</p>
<p>Example: The factors of 12 are 1, 2, 3, 4, 6 and 12.</p>
<h3>2. Multiples</h3>
<p>A multiple is obtained when we multiply a number by whole numbers.</p>
<p>Example: The first five multiples of 3 are 3, 6, 9, 12 and 15.</p>
<h3>3. Common Factors</h3>
<p>Common factors are numbers that divide two or more numbers exactly.</p>
<p>Factors of 16: 1, 2, 4, 8, 16.</p>
<p>Factors of 24: 1, 2, 3, 4, 6, 8, 12, 24.</p>
<p><strong>Common factors:</strong> 1, 2, 4 and 8.</p>
<h3>4. Highest Common Factor (HCF)</h3>
<p>The HCF is the biggest number that divides two or more numbers exactly.</p>
<p>Example: The HCF of 8 and 12 is 4.</p>
<hr>
<h2>5. Practice Questions</h2>
<div class="practice-question"><label><strong>1.</strong> List all the factors of 12.</label><input id="q1"></div>
<div class="practice-question"><label><strong>2.</strong> Write the first five multiples of 4.</label><input id="q2"></div>
<div class="practice-question"><label><strong>3.</strong> List all the common factors of 16 and 24.</label><input id="q3"></div>
<div class="practice-question"><label><strong>4.</strong> Find the HCF of 8 and 12.</label><input id="q4"></div>
<div class="practice-question"><label><strong>5.</strong> Is 5 a factor of 30? Write Yes or No.</label><input id="q5"></div>
<button id="checkPractice" type="button">Check My Answers</button>
<div id="practiceResult"></div>
<hr>
<h2>6. Mini Test</h2>
<form id="miniTest">
<p><strong>1. Which of these is a factor of 18?</strong></p>
<label><input type="radio" name="m1" value="a"> 5</label><br>
<label><input type="radio" name="m1" value="b"> 3</label><br>
<label><input type="radio" name="m1" value="c"> 7</label><br>
<p><strong>2. Which of these is a multiple of 5?</strong></p>
<label><input type="radio" name="m2" value="a"> 7</label><br>
<label><input type="radio" name="m2" value="b"> 12</label><br>
<label><input type="radio" name="m2" value="c"> 15</label><br>
<p><strong>3. What are the common factors of 12 and 18?</strong></p>
<label><input type="radio" name="m3" value="a"> 1, 2, 3 and 6</label><br>
<label><input type="radio" name="m3" value="b"> 1, 2 and 4</label><br>
<label><input type="radio" name="m3" value="c"> 2, 4 and 8</label><br>
<p><strong>4. What is the HCF of 8 and 12?</strong></p>
<label><input type="radio" name="m4" value="a"> 2</label><br>
<label><input type="radio" name="m4" value="b"> 3</label><br>
<label><input type="radio" name="m4" value="c"> 4</label><br>
<p><strong>5. Is 7 a factor of 42?</strong></p>
<label><input type="radio" name="m5" value="a"> No</label><br>
<label><input type="radio" name="m5" value="b"> Yes</label><br>
<label><input type="radio" name="m5" value="c"> Cannot be determined</label><br>
<button type="submit" id="submitTest">Submit Mini Test</button>
</form>
<div id="testResult"></div>
`;

const fractionsLesson = `
<h2>Fractions</h2>
<h3>1. Introduction</h3>
<p>A fraction is a part of a whole. It is used when something is divided into equal parts.</p>
<p>Example: If a pizza is divided into 4 equal parts and you take 1 part, you have taken 1/4.</p>
<h3>2. Parts of a Fraction</h3>
<ul>
<li><strong>Numerator:</strong> The top number. It tells us how many parts we have.</li>
<li><strong>Denominator:</strong> The bottom number. It tells us the total number of equal parts.</li>
</ul>
<p>In 3/5, 3 is the numerator and 5 is the denominator.</p>
<h3>3. Types of Fractions</h3>
<p><strong>Proper Fraction:</strong> Numerator smaller than denominator. Example: 2/3.</p>
<p><strong>Improper Fraction:</strong> Numerator equal to or greater than denominator. Example: 5/4.</p>
<p><strong>Mixed Number:</strong> A whole number and a fraction together. Example: 1 1/2.</p>
<h3>4. Equivalent Fractions</h3>
<p>Equivalent fractions have different numbers but represent the same value.</p>
<p>Example: 1/2 = 2/4 = 3/6.</p>
<h3>5. Simplifying Fractions</h3>
<p>Divide the numerator and denominator by the same number.</p>
<p>Example: 4/8 = 1/2.</p>
<h3>6. Adding Fractions with the Same Denominator</h3>
<p>Add the numerators and keep the denominator the same.</p>
<p>Example: 1/5 + 2/5 = 3/5.</p>
<h3>7. Finding a Fraction of a Quantity</h3>
<p>Divide the quantity by the denominator and multiply by the numerator.</p>
<p>Example: Find 3/4 of 20.</p>
<p>20 ÷ 4 = 5. Then 5 × 3 = 15.</p>
<hr>
<h2>8. Practice Questions</h2>
<div class="practice-question"><label><strong>1.</strong> What is the numerator of 3/5?</label><input id="q1"></div>
<div class="practice-question"><label><strong>2.</strong> What is the denominator of 2/7?</label><input id="q2"></div>
<div class="practice-question"><label><strong>3.</strong> Simplify 2/4.</label><input id="q3"></div>
<div class="practice-question"><label><strong>4.</strong> Add 1/4 + 2/4.</label><input id="q4"></div>
<div class="practice-question"><label><strong>5.</strong> Find 3/4 of 20.</label><input id="q5"></div>
<button id="checkPractice" type="button">Check My Answers</button>
<div id="practiceResult"></div>
<hr>
<h2>9. Mini Test</h2>
<form id="miniTest">
<p><strong>1. What is the numerator of 4/7?</strong></p>
<label><input type="radio" name="m1" value="a"> 7</label><br>
<label><input type="radio" name="m1" value="b"> 4</label><br>
<label><input type="radio" name="m1" value="c"> 11</label><br>
<p><strong>2. Which of these is a proper fraction?</strong></p>
<label><input type="radio" name="m2" value="a"> 5/3</label><br>
<label><input type="radio" name="m2" value="b"> 7/4</label><br>
<label><input type="radio" name="m2" value="c"> 2/5</label><br>
<p><strong>3. What is the simplest form of 4/8?</strong></p>
<label><input type="radio" name="m3" value="a"> 1/2</label><br>
<label><input type="radio" name="m3" value="b"> 2/3</label><br>
<label><input type="radio" name="m3" value="c"> 3/4</label><br>
<p><strong>4. What is 1/5 + 2/5?</strong></p>
<label><input type="radio" name="m4" value="a"> 3/10</label><br>
<label><input type="radio" name="m4" value="b"> 2/5</label><br>
<label><input type="radio" name="m4" value="c"> 3/5</label><br>
<p><strong>5. Find 1/2 of 10.</strong></p>
<label><input type="radio" name="m5" value="a"> 2</label><br>
<label><input type="radio" name="m5" value="b"> 5</label><br>
<label><input type="radio" name="m5" value="c"> 10</label><br>
<button type="submit" id="submitTest">Submit Mini Test</button>
</form>
<div id="testResult"></div>
`;

const decimalsLesson = `
<h2>Decimals</h2>
<h3>1. Introduction</h3>
<p>A decimal is a number that has a decimal point. It is used to show parts of a whole.</p>
<p>Examples: 2.5, 3.75, 0.4 and 10.25.</p>
<h3>2. Decimal Place Values</h3>
<p>The first digit after the decimal point represents tenths. The second digit represents hundredths.</p>
<p>In 3.45: 3 = units, 4 = tenths and 5 = hundredths.</p>
<h3>3. Reading Decimals</h3>
<ul><li>0.5 = five tenths</li><li>0.25 = twenty-five hundredths</li><li>1.75 = one and seventy-five hundredths</li></ul>
<h3>4. Changing Fractions to Decimals</h3>
<p>Divide the numerator by the denominator.</p>
<p>1/2 = 1 ÷ 2 = 0.5. 3/4 = 3 ÷ 4 = 0.75.</p>
<h3>5. Comparing Decimals</h3>
<p>Compare digits from left to right. You can add zeros at the end to make decimal places equal.</p>
<p>Example: 0.70 is greater than 0.65.</p>
<h3>6. Adding Decimals</h3>
<p>Arrange the decimal points in a straight line before adding.</p>
<pre>  2.5
+ 1.3
-----
  3.8</pre>
<h3>7. Subtracting Decimals</h3>
<pre>  4.8
- 2.3
-----
  2.5</pre>
<h3>8. Multiplying a Decimal by a Whole Number</h3>
<p>Example: 2.5 × 3 = 7.5.</p>
<hr>
<h2>9. Practice Questions</h2>
<div class="practice-question"><label><strong>1.</strong> What is the value of 5 in 3.54?</label><input id="q1"></div>
<div class="practice-question"><label><strong>2.</strong> Change 1/2 to a decimal.</label><input id="q2"></div>
<div class="practice-question"><label><strong>3.</strong> Which is greater: 0.8 or 0.65?</label><input id="q3"></div>
<div class="practice-question"><label><strong>4.</strong> Add 2.4 + 1.3.</label><input id="q4"></div>
<div class="practice-question"><label><strong>5.</strong> Subtract 5.7 - 2.2.</label><input id="q5"></div>
<button id="checkPractice" type="button">Check My Answers</button>
<div id="practiceResult"></div>
<hr>
<h2>10. Mini Test</h2>
<form id="miniTest">
<p><strong>1. What is the value of 6 in 2.64?</strong></p>
<label><input type="radio" name="m1" value="a"> 6 units</label><br>
<label><input type="radio" name="m1" value="b"> 6 tenths</label><br>
<label><input type="radio" name="m1" value="c"> 6 hundredths</label><br>
<p><strong>2. What is 1/4 as a decimal?</strong></p>
<label><input type="radio" name="m2" value="a"> 0.25</label><br>
<label><input type="radio" name="m2" value="b"> 0.5</label><br>
<label><input type="radio" name="m2" value="c"> 0.75</label><br>
<p><strong>3. Which is the greatest number?</strong></p>
<label><input type="radio" name="m3" value="a"> 0.45</label><br>
<label><input type="radio" name="m3" value="b"> 0.54</label><br>
<label><input type="radio" name="m3" value="c"> 0.5</label><br>
<p><strong>4. What is 1.5 + 2.3?</strong></p>
<label><input type="radio" name="m4" value="a"> 3.5</label><br>
<label><input type="radio" name="m4" value="b"> 3.8</label><br>
<label><input type="radio" name="m4" value="c"> 4.8</label><br>
<p><strong>5. What is 4.6 - 1.2?</strong></p>
<label><input type="radio" name="m5" value="a"> 3.4</label><br>
<label><input type="radio" name="m5" value="b"> 3.6</label><br>
<label><input type="radio" name="m5" value="c"> 2.4</label><br>
<button type="submit" id="submitTest">Submit Mini Test</button>
</form>
<div id="testResult"></div>
`;

const percentagesLesson = `
<h2>Percentages</h2>
<h3>1. Introduction</h3>
<p>Percentage means a number or amount out of 100. The symbol is %.</p>
<ul><li>50% means 50 out of 100.</li><li>25% means 25 out of 100.</li><li>10% means 10 out of 100.</li><li>100% means the whole amount.</li></ul>
<h3>2. Changing Percentages to Fractions</h3>
<p>Write the percentage over 100 and simplify.</p>
<p>50% = 50/100 = 1/2. 25% = 25/100 = 1/4.</p>
<h3>3. Changing Percentages to Decimals</h3>
<p>Divide the percentage by 100.</p>
<p>50% = 0.5. 25% = 0.25.</p>
<h3>4. Finding a Percentage of a Quantity</h3>
<p>Divide the percentage by 100 and multiply by the quantity.</p>
<p>10% of 200 = 10/100 × 200 = 20.</p>
<p>25% of 80 = 25/100 × 80 = 20.</p>
<p>50% of 60 = 50/100 × 60 = 30.</p>
<h3>5. Real-Life Example: School Attendance</h3>
<p>A school has 200 students. If 10% are absent:</p>
<p>10/100 × 200 = 20 students absent.</p>
<p>Students present = 200 - 20 = 180.</p>
<h3>6. Another School Example</h3>
<p>A class has 40 students. If 25% are girls:</p>
<p>25/100 × 40 = 10 girls.</p>
<hr>
<h2>7. Practice Questions</h2>
<div class="practice-question"><label><strong>1.</strong> Change 50% to a fraction in its simplest form.</label><input id="q1"></div>
<div class="practice-question"><label><strong>2.</strong> Change 25% to a decimal.</label><input id="q2"></div>
<div class="practice-question"><label><strong>3.</strong> Find 10% of 200.</label><input id="q3"></div>
<div class="practice-question"><label><strong>4.</strong> Find 25% of 80.</label><input id="q4"></div>
<div class="practice-question"><label><strong>5.</strong> A school has 200 students. If 10% are absent, how many are absent?</label><input id="q5"></div>
<button id="checkPractice" type="button">Check My Answers</button>
<div id="practiceResult"></div>
<hr>
<h2>8. Mini Test</h2>
<form id="miniTest">
<p><strong>1. What does percentage mean?</strong></p>
<label><input type="radio" name="m1" value="a"> Per ten</label><br>
<label><input type="radio" name="m1" value="b"> Per hundred</label><br>
<label><input type="radio" name="m1" value="c"> Per thousand</label><br>
<p><strong>2. What is 50% as a decimal?</strong></p>
<label><input type="radio" name="m2" value="a"> 0.5</label><br>
<label><input type="radio" name="m2" value="b"> 5.0</label><br>
<label><input type="radio" name="m2" value="c"> 0.05</label><br>
<p><strong>3. Find 20% of 100.</strong></p>
<label><input type="radio" name="m3" value="a"> 10</label><br>
<label><input type="radio" name="m3" value="b"> 50</label><br>
<label><input type="radio" name="m3" value="c"> 20</label><br>
<p><strong>4. What is 25% as a fraction in its simplest form?</strong></p>
<label><input type="radio" name="m4" value="a"> 1/2</label><br>
<label><input type="radio" name="m4" value="b"> 1/4</label><br>
<label><input type="radio" name="m4" value="c"> 3/4</label><br>
<p><strong>5. A class has 40 students. 50% are boys. How many boys?</strong></p>
<label><input type="radio" name="m5" value="a"> 10</label><br>
<label><input type="radio" name="m5" value="b"> 15</label><br>
<label><input type="radio" name="m5" value="c"> 20</label><br>
<button type="submit" id="submitTest">Submit Mini Test</button>
</form>
<div id="testResult"></div>
`;

const basicOperationsLesson = `
<h2>Basic Operations</h2>
<h3>1. Introduction</h3>
<p>Basic operations are the four main mathematical processes used when working with numbers.</p>
<ul>
<li><strong>Addition (+):</strong> Finding the total when numbers are put together.</li>
<li><strong>Subtraction (-):</strong> Finding the difference or what remains.</li>
<li><strong>Multiplication (×):</strong> Repeated addition of equal groups.</li>
<li><strong>Division (÷):</strong> Sharing or grouping a quantity equally.</li>
</ul>
<h3>2. Addition</h3>
<p>Add 245 and 132.</p>
<pre>  245
+ 132
-----
  377</pre>
<h3>3. Subtraction</h3>
<p>Subtract 178 from 500.</p>
<pre>  500
- 178
-----
  322</pre>
<h3>4. Multiplication</h3>
<p>24 × 6 = 144.</p>
<h3>5. Division</h3>
<p>84 ÷ 7 = 12.</p>
<h3>6. Order of Operations (BODMAS)</h3>
<ul>
<li><strong>B – Brackets:</strong> Work out anything inside brackets first.</li>
<li><strong>O – Orders:</strong> Work out powers and roots.</li>
<li><strong>D – Division:</strong> Divide.</li>
<li><strong>M – Multiplication:</strong> Multiply.</li>
<li><strong>A – Addition:</strong> Add.</li>
<li><strong>S – Subtraction:</strong> Subtract.</li>
</ul>
<p>Division and multiplication have equal priority, so work from left to right. Addition and subtraction also have equal priority, so work from left to right.</p>
<h3>7. Worked Examples</h3>
<p>6 + 4 × 2 = 6 + 8 = 14.</p>
<p>(6 + 4) × 2 = 10 × 2 = 20.</p>
<p>20 - 12 ÷ 3 = 20 - 4 = 16.</p>
<h3>8. Remember</h3>
<p>Addition finds the total. Subtraction finds the difference. Multiplication is repeated addition. Division is equal sharing. Follow BODMAS when necessary.</p>
<hr>
<h2>9. Practice Questions</h2>
<div class="practice-question"><label><strong>1.</strong> Add 245 + 132.</label><input id="q1"></div>
<div class="practice-question"><label><strong>2.</strong> Subtract 178 from 500.</label><input id="q2"></div>
<div class="practice-question"><label><strong>3.</strong> Multiply 24 × 6.</label><input id="q3"></div>
<div class="practice-question"><label><strong>4.</strong> Divide 84 ÷ 7.</label><input id="q4"></div>
<div class="practice-question"><label><strong>5.</strong> Calculate 8 + 3 × 4 using BODMAS.</label><input id="q5"></div>
<button id="checkPractice" type="button">Check My Answers</button>
<div id="practiceResult"></div>
<hr>
<h2>10. Mini Test</h2>
<form id="miniTest">
<p><strong>1. What is 125 + 75?</strong></p>
<label><input type="radio" name="m1" value="a"> 190</label><br>
<label><input type="radio" name="m1" value="b"> 200</label><br>
<label><input type="radio" name="m1" value="c"> 210</label><br>
<p><strong>2. What is 400 - 165?</strong></p>
<label><input type="radio" name="m2" value="a"> 235</label><br>
<label><input type="radio" name="m2" value="b"> 245</label><br>
<label><input type="radio" name="m2" value="c"> 265</label><br>
<p><strong>3. What is 12 × 5?</strong></p>
<label><input type="radio" name="m3" value="a"> 50</label><br>
<label><input type="radio" name="m3" value="b"> 55</label><br>
<label><input type="radio" name="m3" value="c"> 60</label><br>
<p><strong>4. What is 72 ÷ 8?</strong></p>
<label><input type="radio" name="m4" value="a"> 8</label><br>
<label><input type="radio" name="m4" value="b"> 9</label><br>
<label><input type="radio" name="m4" value="c"> 10</label><br>
<p><strong>5. Calculate 5 + 3 × 2 using BODMAS.</strong></p>
<label><input type="radio" name="m5" value="a"> 16</label><br>
<label><input type="radio" name="m5" value="b"> 11</label><br>
<label><input type="radio" name="m5" value="c"> 13</label><br>
<button type="submit" id="submitTest">Submit Mini Test</button>
</form>
<div id="testResult"></div>
`;

const integersLesson = `
<h2>Integers</h2>
<h3>1. Introduction</h3>
<p>Integers are numbers that include positive whole numbers, negative whole numbers and zero.</p>
<p>Examples: -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5.</p>
<p>Integers do not include fractions or decimal numbers.</p>
<h3>2. Positive and Negative Integers</h3>
<p>Positive integers are numbers greater than zero: 1, 2, 3, 4, 5.</p>
<p>Negative integers are numbers less than zero: -1, -2, -3, -4, -5.</p>
<p>Zero is neither positive nor negative.</p>
<h3>3. Integers on a Number Line</h3>
<pre>-5  -4  -3  -2  -1   0   1   2   3   4   5</pre>
<ul><li>Negative numbers are on the left of zero.</li><li>Positive numbers are on the right of zero.</li><li>Zero is in the middle.</li></ul>
<h3>4. Comparing Integers</h3>
<p>Numbers farther to the right on a number line are greater.</p>
<p>For example, -1 is greater than -4. Also, 2 is greater than -2.</p>
<h3>5. Arranging Integers</h3>
<p>Arrange 3, -2, 0, -5, 4 from smallest to greatest.</p>
<p><strong>Answer:</strong> -5, -2, 0, 3, 4.</p>
<h3>6. Adding Integers</h3>
<p>3 + 2 = 5.</p>
<p>-3 + (-2) = -5.</p>
<p>-5 + 8 = 3.</p>
<h3>7. Subtracting Integers</h3>
<p>8 - 3 = 5.</p>
<p>Subtracting a negative number is the same as adding its positive value.</p>
<p>5 - (-2) = 5 + 2 = 7.</p>
<p>-3 - 2 = -5.</p>
<h3>8. Worked Examples</h3>
<p>-4 + 7 = 3.</p>
<p>-6 + (-3) = -9.</p>
<p>9 - 12 = -3.</p>
<p>6 - (-4) = 10.</p>
<h3>9. Remember</h3>
<ul><li>Positive integers are greater than zero.</li><li>Negative integers are less than zero.</li><li>Zero is neither positive nor negative.</li><li>Numbers on the right of a number line are greater.</li><li>Subtracting a negative number is like adding.</li></ul>
<hr>
<h2>10. Practice Questions</h2>
<div class="practice-question"><label><strong>1.</strong> Write one example of a negative integer.</label><input id="q1"></div>
<div class="practice-question"><label><strong>2.</strong> Which is greater: -2 or -5?</label><input id="q2"></div>
<div class="practice-question"><label><strong>3.</strong> Calculate -3 + 7.</label><input id="q3"></div>
<div class="practice-question"><label><strong>4.</strong> Calculate -4 + (-3).</label><input id="q4"></div>
<div class="practice-question"><label><strong>5.</strong> Calculate 8 - (-2).</label><input id="q5"></div>
<button id="checkPractice" type="button">Check My Answers</button>
<div id="practiceResult"></div>
<hr>
<h2>11. Mini Test</h2>
<form id="miniTest">
<p><strong>1. Which of these is a negative integer?</strong></p>
<label><input type="radio" name="m1" value="a"> 5</label><br>
<label><input type="radio" name="m1" value="b"> -3</label><br>
<label><input type="radio" name="m1" value="c"> 0</label><br>
<p><strong>2. Which number is greater?</strong></p>
<label><input type="radio" name="m2" value="a"> -5</label><br>
<label><input type="radio" name="m2" value="b"> -2</label><br>
<label><input type="radio" name="m2" value="c"> -8</label><br>
<p><strong>3. Calculate -2 + 6.</strong></p>
<label><input type="radio" name="m3" value="a"> -8</label><br>
<label><input type="radio" name="m3" value="b"> -4</label><br>
<label><input type="radio" name="m3" value="c"> 4</label><br>
<p><strong>4. Calculate -5 + (-3).</strong></p>
<label><input type="radio" name="m4" value="a"> -8</label><br>
<label><input type="radio" name="m4" value="b"> 8</label><br>
<label><input type="radio" name="m4" value="c"> -2</label><br>
<p><strong>5. Calculate 7 - (-2).</strong></p>
<label><input type="radio" name="m5" value="a"> 5</label><br>
<label><input type="radio" name="m5" value="b"> 9</label><br>
<label><input type="radio" name="m5" value="c"> -9</label><br>
<button type="submit" id="submitTest">Submit Mini Test</button>
</form>
<div id="testResult"></div>
`;

// =====================================
// SETS - NEW LESSON
// =====================================

const setsLesson = `
<h2>Sets</h2>

<h3>1. Introduction to Sets</h3>
<p>A set is a well-defined collection of different objects or numbers.</p>
<p>The objects in a set are called <strong>elements</strong> or <strong>members</strong>.</p>
<p><strong>Example:</strong> A set of the first five counting numbers is:</p>
<p>A = {1, 2, 3, 4, 5}</p>
<p>The numbers 1, 2, 3, 4 and 5 are the elements of set A.</p>

<h3>2. How Sets Are Written</h3>
<p>Sets are usually named with capital letters such as A, B, C and D.</p>
<p>We use curly brackets { } to show the elements of a set.</p>
<p>Example: B = {a, e, i, o, u}</p>
<p>This is the set of vowels in the English alphabet.</p>

<h3>3. Elements of a Set</h3>
<p>An element is an object or number that belongs to a set.</p>
<p>The symbol <strong>∈</strong> means "belongs to" or "is an element of".</p>
<p>The symbol <strong>∉</strong> means "does not belong to".</p>
<p>Example: If A = {2, 4, 6, 8}:</p>
<ul>
<li>4 ∈ A because 4 belongs to A.</li>
<li>5 ∉ A because 5 does not belong to A.</li>
</ul>

<h3>4. Ways of Describing Sets</h3>
<p><strong>(a) Listing or Roster Method:</strong> We write all the elements inside curly brackets.</p>
<p>Example: A = {2, 4, 6, 8, 10}.</p>
<p><strong>(b) Description Method:</strong> We describe the elements in words.</p>
<p>Example: B is the set of even numbers less than 10.</p>
<p><strong>(c) Set-builder Method:</strong> We describe the rule that the elements follow.</p>
<p>Example: C = {x : x is a whole number less than 5}.</p>

<h3>5. Types of Sets</h3>
<p><strong>Empty Set:</strong> A set that has no elements. It is written as ∅ or { }.</p>
<p>Example: The set of months with 40 days is an empty set.</p>
<p><strong>Finite Set:</strong> A set that has a limited number of elements.</p>
<p>Example: A = {1, 2, 3, 4}.</p>
<p><strong>Infinite Set:</strong> A set that has an unlimited number of elements.</p>
<p>Example: The counting numbers {1, 2, 3, 4, ...}.</p>
<p><strong>Singleton Set:</strong> A set that has only one element.</p>
<p>Example: B = {7}.</p>

<h3>6. Equal Sets</h3>
<p>Two sets are equal if they contain exactly the same elements.</p>
<p>Example: A = {1, 2, 3} and B = {3, 2, 1}.</p>
<p>A and B are equal because they contain the same elements. The order does not matter.</p>

<h3>7. Equivalent Sets</h3>
<p>Two sets are equivalent if they have the same number of elements.</p>
<p>Example: A = {a, b, c} and B = {1, 2, 3}.</p>
<p>Both sets have three elements, so they are equivalent.</p>

<h3>8. Number of Elements</h3>
<p>The number of elements in a set is called its cardinal number.</p>
<p>We write n(A) to mean the number of elements in set A.</p>
<p>Example: A = {2, 4, 6, 8}.</p>
<p>Therefore, n(A) = 4.</p>

<h3>9. Important Rules</h3>
<ul>
<li>Sets are written using curly brackets { }.</li>
<li>Each element is listed only once.</li>
<li>The order of elements does not matter.</li>
<li>A set may be empty, finite or infinite.</li>
<li>Equal sets have exactly the same elements.</li>
<li>Equivalent sets have the same number of elements.</li>
</ul>

<h3>10. Worked Examples</h3>
<p><strong>Example 1:</strong> Write the set of even numbers between 1 and 10.</p>
<p><strong>Answer:</strong> A = {2, 4, 6, 8}.</p>
<p><strong>Example 2:</strong> If B = {a, b, c, d}, find n(B).</p>
<p>There are four elements.</p>
<p><strong>Answer:</strong> n(B) = 4.</p>
<p><strong>Example 3:</strong> If C = {2, 4, 6}, does 5 belong to C?</p>
<p>No. 5 is not an element of C. We write 5 ∉ C.</p>
<p><strong>Example 4:</strong> Are P = {1, 2, 3} and Q = {3, 2, 1} equal?</p>
<p>Yes. They contain exactly the same elements.</p>

<hr>
<h2>11. Practice Questions</h2>
<div class="practice-question"><label><strong>1.</strong> What are the elements of a set called?</label><input id="q1"></div>
<div class="practice-question"><label><strong>2.</strong> Write the set of the first four counting numbers.</label><input id="q2"></div>
<div class="practice-question"><label><strong>3.</strong> If A = {2, 4, 6, 8}, does 5 belong to A? Write Yes or No.</label><input id="q3"></div>
<div class="practice-question"><label><strong>4.</strong> How many elements are in B = {a, e, i, o, u}?</label><input id="q4"></div>
<div class="practice-question"><label><strong>5.</strong> What do we call a set that has only one element?</label><input id="q5"></div>
<button id="checkPractice" type="button">Check My Answers</button>
<div id="practiceResult"></div>

<hr>
<h2>12. Mini Test</h2>
<p>Choose the correct answer for each question.</p>
<form id="miniTest">
<p><strong>1. What is a set?</strong></p>
<label><input type="radio" name="m1" value="a"> A collection of objects</label><br>
<label><input type="radio" name="m1" value="b"> A single number only</label><br>
<label><input type="radio" name="m1" value="c"> A mathematical operation</label><br>

<p><strong>2. Which brackets are used to write a set?</strong></p>
<label><input type="radio" name="m2" value="a"> ( )</label><br>
<label><input type="radio" name="m2" value="b"> { }</label><br>
<label><input type="radio" name="m2" value="c"> [ ]</label><br>

<p><strong>3. Which of these is an empty set?</strong></p>
<label><input type="radio" name="m3" value="a"> {1, 2}</label><br>
<label><input type="radio" name="m3" value="b"> {5}</label><br>
<label><input type="radio" name="m3" value="c"> ∅</label><br>

<p><strong>4. How many elements are in A = {2, 4, 6}?</strong></p>
<label><input type="radio" name="m4" value="a"> 2</label><br>
<label><input type="radio" name="m4" value="b"> 3</label><br>
<label><input type="radio" name="m4" value="c"> 4</label><br>

<p><strong>5. What is a singleton set?</strong></p>
<label><input type="radio" name="m5" value="a"> A set with no elements</label><br>
<label><input type="radio" name="m5" value="b"> A set with many elements</label><br>
<label><input type="radio" name="m5" value="c"> A set with one element</label><br>

<button type="submit" id="submitTest">Submit Mini Test</button>
</form>
<div id="testResult"></div>
`;

const romanNumeralsLesson = `
<h2>ROMAN NUMERALS</h2>
<pre style="white-space:pre-wrap;font-family:inherit;line-height:1.8;">
1 - I          1000 - M
2 - II         2000 - MM
3 - III        3000 - MMM
4 - IV         4000 - IV̄ (4 with bar on top)
5 - V          5000 - V̄
6 - VI         6000 - V̄I
7 - VII        7000 - V̄II
8 - VIII       8000 - V̄III
9 - IX         9000 - ĪX̄
10 - X         10000 - X̄
11 - XI
15 - XV
16 - XVI
17 - XVII
18 - XVIII
19 - XIX
20 - XX
30 - XXX
40 - XL
50 - L
60 - LX
70 - LXX
80 - LXXX
90 - XC
100 - C
200 - CC
300 - CCC
400 - CD
500 - D
600 - DC
700 - DCC
800 - DCCC
900 - CM
</pre>
`;

// =====================================
// LESSON INFORMATION AND ANSWERS
// =====================================

const lessons = {
  "roman-numerals": {
    id: "roman-numerals",
    title: "Roman Numerals",
    html: romanNumeralsLesson
  },

  whole: {
    id: "whole-numbers",
    title: "Whole Numbers",
    html: wholeNumbersLesson,
    practiceAnswers: [
      ["600", "hundreds", "100"],
      ["5000+200+80+1"],
      ["7"],
      ["9000"],
      ["6423"]
    ],
    correctAnswers: { m1: "b", m2: "c", m3: "a", m4: "b", m5: "a" },
    explanations: [
      "The digit 6 is in the hundreds position. Its value is 600.",
      "The expanded form is 5,000 + 200 + 80 + 1.",
      "7 is a whole number.",
      "The value of 9 in 9,125 is 9,000.",
      "6,000 + 400 + 20 + 3 = 6,423."
    ]
  },

  factors: {
    id: "factors-and-multiples",
    title: "Factors and Multiples",
    html: factorsLesson,
    practiceAnswers: [
      ["1234612"],
      ["48121620"],
      ["1248"],
      ["4"],
      ["yes", "y"]
    ],
    correctAnswers: { m1: "b", m2: "c", m3: "a", m4: "c", m5: "b" },
    explanations: [
      "The factors of 12 are 1, 2, 3, 4, 6 and 12.",
      "The first five multiples of 4 are 4, 8, 12, 16 and 20.",
      "The common factors of 16 and 24 are 1, 2, 4 and 8.",
      "The HCF of 8 and 12 is 4.",
      "Yes. 42 ÷ 7 = 6, so 7 is a factor of 42."
    ]
  },

  fractions: {
    id: "fractions",
    title: "Fractions",
    html: fractionsLesson,
    practiceAnswers: [
      ["3"], ["7"], ["1/2"], ["3/4"], ["15"]
    ],
    correctAnswers: { m1: "b", m2: "c", m3: "a", m4: "c", m5: "b" },
    explanations: [
      "The numerator is the top number. In 4/7, it is 4.",
      "2/5 is a proper fraction because its numerator is smaller than its denominator.",
      "4/8 simplifies to 1/2.",
      "1/5 + 2/5 = 3/5.",
      "1/2 of 10 is 10 ÷ 2 = 5."
    ]
  },

  decimals: {
    id: "decimals",
    title: "Decimals",
    html: decimalsLesson,
    practiceAnswers: [
      ["0.05", "5hundredths", "fivehundredths"],
      ["0.5"],
      ["0.8", "0.80"],
      ["3.7"],
      ["3.5"]
    ],
    correctAnswers: { m1: "b", m2: "a", m3: "b", m4: "b", m5: "a" },
    explanations: [
      "The digit 5 is in the hundredths position in 3.54. Its value is 0.05.",
      "1 ÷ 2 = 0.5.",
      "0.8 is greater than 0.65.",
      "2.4 + 1.3 = 3.7.",
      "5.7 - 2.2 = 3.5."
    ]
  },

  percentages: {
    id: "percentages",
    title: "Percentages",
    html: percentagesLesson,
    practiceAnswers: [
      ["1/2", "0.5"],
      ["0.25"],
      ["20"],
      ["20"],
      ["20"]
    ],
    correctAnswers: { m1: "b", m2: "a", m3: "c", m4: "b", m5: "c" },
    explanations: [
      "Percentage means per hundred.",
      "50 ÷ 100 = 0.5.",
      "20% of 100 = 20.",
      "25/100 simplifies to 1/4.",
      "50% of 40 = 20 boys."
    ]
  },

  "basic-operations": {
    id: "basic-operations",
    title: "Basic Operations",
    html: basicOperationsLesson,
    practiceAnswers: [
      ["377"], ["322"], ["144"], ["12"], ["20"]
    ],
    correctAnswers: { m1: "b", m2: "a", m3: "c", m4: "b", m5: "b" },
    explanations: [
      "125 + 75 = 200.",
      "400 - 165 = 235.",
      "12 × 5 = 60.",
      "72 ÷ 8 = 9.",
      "Multiply first: 3 × 2 = 6. Then add 5. The answer is 11."
    ]
  },

  integers: {
    id: "integers",
    title: "Integers",
    html: integersLesson,
    practiceAnswers: [
      ["-1", "-2", "-3", "-4", "-5", "-6", "-7", "-8", "-9", "-10"],
      ["-2"],
      ["4"],
      ["-7"],
      ["10"]
    ],
    correctAnswers: { m1: "b", m2: "b", m3: "c", m4: "a", m5: "b" },
    explanations: [
      "-3 is a negative integer.",
      "-2 is greater than -5 because it is farther to the right on the number line.",
      "-2 + 6 = 4.",
      "-5 + (-3) = -8.",
      "7 - (-2) = 7 + 2 = 9."
    ]
  },

  sets: {
    id: "sets",
    title: "Sets",
    html: setsLesson,
    practiceAnswers: [
      ["elements", "members"],
      ["1234"],
      ["no", "n"],
      ["5"],
      ["singleton", "singletonset"]
    ],
    correctAnswers: { m1: "a", m2: "b", m3: "c", m4: "b", m5: "c" },
    explanations: [
      "The objects in a set are called elements or members.",
      "The first four counting numbers are 1, 2, 3 and 4.",
      "5 does not belong to A because it is not listed in the set.",
      "There are five vowels in the set.",
      "A singleton set contains exactly one element."
    ]
  }
};

// =====================================
// ANSWER NORMALISATION
// =====================================

function normalise(value) {
  return String(value)
    .toLowerCase()
    .replace(/,/g, "")
    .replace(/\band\b/g, "")
    .replace(/;/g, "")
    .replace(/\s+/g, "")
    .replace(/=/g, "");
}

// =====================================
// TOPIC BUTTONS
// =====================================

function addTopicButton(topic, title) {
  const existing = document.querySelector(
    `[data-topic="${topic}"]`
  );

  if (existing) return;

  const template = document.querySelector(
    '[data-topic="percentages"]'
  );

  if (!template) {
    console.error("Could not find the topic button template.");
    return;
  }

  const button = template.cloneNode(true);
  button.dataset.topic = topic;
  button.textContent = title;
  button.classList.remove("active");

  template.parentNode.appendChild(button);
}

function addMissingTopicButtons() {
  addTopicButton("roman-numerals", "Roman Numerals");
  addTopicButton("basic-operations", "Basic Operations");
  addTopicButton("integers", "Integers");
  addTopicButton("sets", "Sets");
}

// =====================================
// PROGRESS DISPLAY
// =====================================

function createProgressDisplay() {
  let panel = document.querySelector("#progressSummary");

  if (!panel) {
    panel = document.createElement("div");
    panel.id = "progressSummary";
    panel.style.cssText =
      "background:#eef4ff;padding:16px;border-radius:10px;margin-bottom:20px;";

    lessonContent.parentNode.insertBefore(panel, lessonContent);
  }

  return panel;
}

async function loadProgress(lessonId, lessonTitle) {
  const panel = createProgressDisplay();

  try {
    const progressRef = doc(
      db,
      "students",
      currentStudentId,
      "lessonProgress",
      lessonId
    );

    const snapshot = await getDoc(progressRef);

    if (!snapshot.exists()) {
      panel.innerHTML = `
        <h3>Your Learning Progress: ${lessonTitle}</h3>
        <p>You have not completed this mini-test yet.</p>
      `;
      return;
    }

    const progress = snapshot.data();

    panel.innerHTML = `
      <h3>Your Learning Progress: ${lessonTitle}</h3>
      <p>Latest Score: <strong>${progress.latestScore}/5</strong></p>
      <p>Best Score: <strong>${progress.bestScore}/5</strong></p>
      <p>Attempts: <strong>${progress.attempts}</strong></p>
      <p>Lesson Status: <strong>${progress.completed ? "Completed" : "Not completed"}</strong></p>
    `;

  } catch (error) {
    console.error("Progress loading error:", error);
    panel.textContent = "Unable to load your saved progress.";
  }
}

// =====================================
// SAVE PROGRESS
// =====================================

async function saveProgress(lessonId, lessonTitle, score) {
  const progressRef = doc(
    db,
    "students",
    currentStudentId,
    "lessonProgress",
    lessonId
  );

  const previousSnapshot = await getDoc(progressRef);

  let attempts = 1;
  let bestScore = score;

  if (previousSnapshot.exists()) {
    const previous = previousSnapshot.data();
    attempts = previous.attempts + 1;
    bestScore = Math.max(previous.bestScore, score);
  }

  await setDoc(progressRef, {
    latestScore: score,
    bestScore,
    attempts,
    completed: true,
    updatedAt: serverTimestamp()
  });

  await loadProgress(lessonId, lessonTitle);
}

// =====================================
// SHOW LESSON AND HANDLE QUESTIONS
// =====================================

function showLesson(topic) {
  const lesson = lessons[topic];

  if (!lesson) {
    lessonContent.innerHTML = "<p>Lesson not found.</p>";
    return;
  }

  lessonContent.innerHTML = lesson.html;

  const checkPracticeButton = document.querySelector("#checkPractice");

  if (checkPracticeButton) {
    checkPracticeButton.addEventListener("click", () => {
      let score = 0;

      lesson.practiceAnswers.forEach((correctAnswersList, index) => {
        const input = document.querySelector("#q" + (index + 1));
        const answer = normalise(input.value);

        const correct = correctAnswersList.includes(answer);

        input.style.border = correct
          ? "2px solid green"
          : "2px solid red";

        if (correct) score++;
      });

      document.querySelector("#practiceResult").innerHTML = `
        <h3>Your Practice Score: ${score}/5</h3>
        <p>${score === 5
          ? "Excellent work! All your answers are correct."
          : "Good effort! Review your answers and try again."}</p>
      `;
    });
  }

  const miniTestForm = document.querySelector("#miniTest");

  if (miniTestForm) {
    miniTestForm.addEventListener("submit", async event => {

      event.preventDefault();

      const submitButton = document.querySelector("#submitTest");
      const resultBox = document.querySelector("#testResult");

      if (!accessGranted || !currentStudentId) return;

      submitButton.disabled = true;
      submitButton.textContent = "Saving your result...";

      let score = 0;

      const review = Object.entries(lesson.correctAnswers).map(
        ([question, answer], index) => {

          const selected = document.querySelector(
            `input[name="${question}"]:checked`
          );

          const correct = selected && selected.value === answer;

          if (correct) score++;

          return `
            <p>
              <strong>Question ${index + 1}:</strong>
              ${correct ? "Correct!" : "Incorrect."}
              <br>${lesson.explanations[index]}
            </p>
          `;
        }
      ).join("");

      resultBox.innerHTML = `
        <h3>Your Mini Test Score: ${score}/5</h3>
        <h3>Answer Review</h3>
        ${review}
        <p>Saving your result to your student account...</p>
      `;

      try {
        await saveProgress(lesson.id, lesson.title, score);

        resultBox.innerHTML = `
          <h3>Your Mini Test Score: ${score}/5</h3>
          <p>${score >= 4
            ? "Excellent work! Keep it up."
            : "Good effort! Study the lesson and try again."}</p>
          <h3>Answer Review</h3>
          ${review}
          <p><strong>Your result has been saved successfully!</strong></p>
        `;

      } catch (error) {
        console.error("Saving result error:", error);

        resultBox.innerHTML += `
          <p style="color:red;">
            Your score was calculated, but could not be saved.
            Please try again.
          </p>
        `;

      } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Submit Mini Test";
      }
    });
  }
}

// =====================================
// TOPIC BUTTON LISTENERS
// =====================================

function initialiseTopicButtons() {
  if (topicListenersAdded) return;

  const topicContainer = document.querySelector(
    '[data-topic="whole"]'
  )?.parentNode;

  if (!topicContainer) {
    console.error("Topic button container not found.");
    return;
  }

  topicContainer.addEventListener("click", async event => {
    const button = event.target.closest(".topic-button");

    if (!button || !topicContainer.contains(button)) return;
    if (!accessGranted) return;

    const topic = button.dataset.topic;

    if (!lessons[topic]) return;

    document.querySelectorAll(".topic-button").forEach(item => {
      item.classList.remove("active");
    });

    button.classList.add("active");

    showLesson(topic);

    await loadProgress(
      lessons[topic].id,
      lessons[topic].title
    );
  });

  topicListenersAdded = true;
}

// =====================================
// STUDENT LOGIN AND SUBSCRIPTION
// =====================================

onAuthStateChanged(auth, async user => {

  if (!user) {
    window.location.href = "login.html";
    return;
  }

  try {
    const snapshot = await getDoc(
      doc(db, "students", user.uid)
    );

    if (!snapshot.exists()) {
      throw new Error("Student account not found.");
    }

    const profile = snapshot.data();

    if (profile.role !== "student") {
      throw new Error("This page is for student accounts only.");
    }

    const expiry = profile.subscriptionExpiresAt;

    const active =
      profile.paymentStatus === "approved" &&
      profile.subscriptionStatus === "active" &&
      expiry &&
      typeof expiry.toDate === "function" &&
      expiry.toDate().getTime() > Date.now();

    if (!active) {
      accessGranted = false;
      accessMessage.textContent =
        "Your subscription is inactive or expired. Please contact STAR LEARN administration.";
      learningArea.hidden = true;
      return;
    }

    accessGranted = true;
    currentStudentId = user.uid;

    studentWelcome.textContent =
      `Welcome, ${profile.fullName} (${profile.studentId})`;

    accessMessage.textContent =
      "Your subscription is active. Enjoy learning!";

    learningArea.hidden = false;

    addMissingTopicButtons();
    initialiseTopicButtons();

    document.querySelectorAll(".topic-button").forEach(button => {
      button.classList.remove("active");
    });

    const wholeButton = document.querySelector(
      '[data-topic="whole"]'
    );

    if (wholeButton) wholeButton.classList.add("active");

    showLesson("whole");
    await loadProgress("whole-numbers", "Whole Numbers");

  } catch (error) {
    console.error("Student access error:", error);

    accessGranted = false;

    accessMessage.textContent =
      error.message || "Unable to verify your learning access.";

    learningArea.hidden = true;
  }
});
